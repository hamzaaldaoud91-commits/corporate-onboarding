import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { UiMessage } from '../../../../_models/ui-message.models';
import { ReferenceDataService } from '../../../../_services/reference-data.service';
import { ConfirmDialogService } from '../../../../_shared/confirm-dialog/confirm-dialog.service';
import { FieldControlDirective, FormFieldComponent } from '../../../../_shared/form-field/form-field.component';
import { WizardActionsComponent } from '../../../../_shared/wizard-actions/wizard-actions.component';
import { formatFileSize } from '../../../../_utils/file-check';
import { maskMobile } from '../../../../_utils/masking';
import { totalOwnership } from '../../../../_validation/stakeholder.schema';
import { problemMessage, toApiProblem } from '../../../../core/http/api-problem';
import { LanguageService } from '../../../../core/i18n/language.service';
import { OnboardingStore } from '../../onboarding.store';
import { injectStepTools } from '../../step-tools';
import { stepSlug } from '../../wizard-steps';

@Component({
  selector: 'app-review-step',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    DatePipe,
    DecimalPipe,
    FormFieldComponent,
    FieldControlDirective,
    WizardActionsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './review-step.component.html',
})
export class ReviewStepComponent {
  protected readonly store = inject(OnboardingStore);
  protected readonly refData = inject(ReferenceDataService);
  protected readonly language = inject(LanguageService);
  private readonly dialogs = inject(ConfirmDialogService);
  private readonly router = inject(Router);
  protected readonly tools = injectStepTools(6);
  protected readonly form = this.store.consentsForm;

  protected readonly application = this.store.application;
  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly canSubmit = computed(() => this.status() === 'VALID');
  protected readonly failure = signal<UiMessage | null>(null);

  protected readonly checklist = computed(() => this.refData.checklist(this.application()?.company.companyType));
  protected readonly total = computed(() => totalOwnership(this.application()?.stakeholders ?? []));
  protected readonly maskMobile = maskMobile;
  protected readonly formatFileSize = formatFileSize;

  protected editLink(step: number): unknown[] {
    return ['/onboarding', this.store.id(), stepSlug(step)];
  }

  protected documentFor(code: string) {
    return this.application()?.documents.find((document) => document.documentType === code) ?? null;
  }

  protected showTerms(kind: 'kfs' | 'terms'): void {
    void this.dialogs.choose<boolean>({
      title: { key: `review.${kind}Title` },
      message: { key: `review.${kind}Text` },
      actions: [{ label: 'common.close', value: true, kind: 'primary' }],
    });
  }

  protected submit(): void {
    if (!this.canSubmit()) {
      this.tools.revealErrors(this.form);
      return;
    }

    this.failure.set(null);
    this.store.submit().subscribe({
      next: (submission) => void this.router.navigate(['/applications', submission.applicationId, 'submitted']),
      error: (error: unknown) => {
        const problem = toApiProblem(error);
        this.failure.set(problemMessage(problem));
        this.tools.announce(problemMessage(problem).key);
      },
    });
  }
}
