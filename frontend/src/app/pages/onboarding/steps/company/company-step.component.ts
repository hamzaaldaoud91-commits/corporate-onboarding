import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { distinctUntilChanged, map, pairwise, startWith } from 'rxjs';
import { CompanyCategory } from '../../../../_models/application.models';
import { ReferenceDataService } from '../../../../_services/reference-data.service';
import { ConfirmDialogService } from '../../../../_shared/confirm-dialog/confirm-dialog.service';
import { FieldControlDirective, FormFieldComponent } from '../../../../_shared/form-field/form-field.component';
import { MultiSelectComponent } from '../../../../_shared/multi-select/multi-select.component';
import { WizardActionsComponent } from '../../../../_shared/wizard-actions/wizard-actions.component';
import { setServerErrors } from '../../../../_validation/zod-form';
import { problemMessage, toApiProblem } from '../../../../core/http/api-problem';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ToastService } from '../../../../core/toast/toast.service';
import { OnboardingStore } from '../../onboarding.store';
import { injectStepTools } from '../../step-tools';

@Component({
  selector: 'app-company-step',
  imports: [ReactiveFormsModule, TranslatePipe, FormFieldComponent, FieldControlDirective, MultiSelectComponent, WizardActionsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './company-step.component.html',
})
export class CompanyStepComponent {
  protected readonly store = inject(OnboardingStore);
  protected readonly refData = inject(ReferenceDataService);
  protected readonly language = inject(LanguageService);
  private readonly dialogs = inject(ConfirmDialogService);
  private readonly toasts = inject(ToastService);
  protected readonly tools = injectStepTools(3);
  protected readonly form = this.store.companyForm;

  private readonly value = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });
  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });

  protected readonly industries = computed(() => this.refData.options('industries', this.value().sector || null));
  protected readonly branches = computed(() => this.refData.options('branches', this.value().emirate || null));
  protected readonly currencies = computed(() =>
    this.refData.options('currencies').map((option) => ({ value: option.code, label: this.language.nameOf(option) })),
  );
  protected readonly canProceed = computed(() => this.status() === 'VALID');

  constructor() {
    this.clearWhenParentChanges('sector', 'industry');
    this.clearWhenParentChanges('emirate', 'branch');
  }

  protected async next(): Promise<void> {
    if (!this.canProceed()) {
      this.tools.revealErrors(this.form);
      return;
    }
    if (!(await this.confirmTypeChange())) return;

    this.store.saveCompany().subscribe({
      next: () => this.tools.goNext(),
      error: (failure: unknown) => {
        const problem = toApiProblem(failure);
        setServerErrors(this.form, problem.fieldErrors);
        const message = problemMessage(problem);
        this.toasts.error(message.key, message.params);
      },
    });
  }

  private async confirmTypeChange(): Promise<boolean> {
    const saved = this.store.application()?.company.companyType;
    const chosen = this.form.controls.companyType.value as CompanyCategory;
    if (!saved || saved === chosen) return true;

    const kept = new Set(this.refData.checklist(chosen).map((requirement) => requirement.code));
    const dropped = this.store.documents().filter((document) => !kept.has(document.documentType)).length;
    if (dropped === 0) return true;

    return this.dialogs.confirm('steps.company.typeChangeTitle', 'steps.company.typeChangeMessage', 'steps.company.typeChangeConfirm', {
      count: dropped,
    });
  }

  private clearWhenParentChanges(parent: 'sector' | 'emirate', child: 'industry' | 'branch'): void {
    this.form.controls[parent].valueChanges
      .pipe(startWith(this.form.controls[parent].value), distinctUntilChanged(), pairwise(), takeUntilDestroyed())
      .subscribe(() => this.form.controls[child].setValue(''));
  }
}
