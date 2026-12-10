import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { TradeLicenceOcr, TradeLicenceUpload } from '../../../../_models/document.models';
import { injectFileUpload } from '../../../../_hooks/inject-file-upload';
import { AuditService } from '../../../../_services/audit.service';
import { DocumentsService } from '../../../../_services/documents.service';
import { ReferenceDataService } from '../../../../_services/reference-data.service';
import { ConfirmDialogService } from '../../../../_shared/confirm-dialog/confirm-dialog.service';
import { FileDropComponent } from '../../../../_shared/file-drop/file-drop.component';
import { FieldControlDirective, FormFieldComponent } from '../../../../_shared/form-field/form-field.component';
import { UploadStatusComponent } from '../../../../_shared/upload-status/upload-status.component';
import { WizardActionsComponent } from '../../../../_shared/wizard-actions/wizard-actions.component';
import { V } from '../../../../_validation/messages';
import { setServerErrors, zodErrorFor } from '../../../../_validation/zod-form';
import { ApiProblem, problemMessage, problemString, toApiProblem } from '../../../../core/http/api-problem';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ToastService } from '../../../../core/toast/toast.service';
import { todayIso } from '../../../../_utils/dates';
import { OnboardingStore } from '../../onboarding.store';
import { injectStepTools } from '../../step-tools';

const LICENCE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'] as const;

@Component({
  selector: 'app-trade-licence-step',
  imports: [
    ReactiveFormsModule,
    TranslatePipe,
    FormFieldComponent,
    FieldControlDirective,
    FileDropComponent,
    UploadStatusComponent,
    WizardActionsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trade-licence-step.component.html',
})
export class TradeLicenceStepComponent {
  protected readonly store = inject(OnboardingStore);
  protected readonly refData = inject(ReferenceDataService);
  protected readonly language = inject(LanguageService);
  private readonly documents = inject(DocumentsService);
  private readonly dialogs = inject(ConfirmDialogService);
  private readonly audit = inject(AuditService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly tools = injectStepTools(2);
  protected readonly form = this.store.licenceForm;

  protected readonly accept = LICENCE_EXTENSIONS;
  protected readonly maxSizeMb = computed(() => this.refData.data()?.tradeLicenceMaxSizeMb ?? 10);
  protected readonly today = todayIso();
  protected readonly ocr = signal<TradeLicenceOcr | null>(null);

  protected readonly upload = injectFileUpload<TradeLicenceUpload>({
    accept: () => LICENCE_EXTENSIONS,
    maxSizeMb: () => this.maxSizeMb(),
    upload: (file) => this.documents.uploadTradeLicence(this.store.id() ?? '', file),
    onUploaded: (result) => {
      this.store.applyOcr(result);
      this.ocr.set(result.ocr);
      this.tools.announce(result.ocr.succeeded ? 'steps.tradeLicence.ocrFilled' : 'steps.tradeLicence.ocrFailed');
    },
    audit: { documentType: () => 'trade-licence', applicationId: () => this.store.id() },
  });

  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  private readonly changes = toSignal(this.form.events.pipe(map((_, index) => index)), { initialValue: 0 });

  protected readonly locked = computed(() => this.store.application()?.tradeLicence.isLocked ?? false);
  protected readonly busy = computed(() => ['checking', 'uploading'].includes(this.upload.status()));
  protected readonly canProceed = computed(() => this.status() === 'VALID' && !this.busy());
  protected readonly expired = computed(() => {
    this.changes();
    return zodErrorFor(this.form.controls.expiryDate) === V.licenceExpired && this.form.controls.expiryDate.value !== '';
  });
  protected readonly fileError = computed(() => {
    this.changes();
    return this.form.controls.fileId.touched ? zodErrorFor(this.form.controls.fileId) : null;
  });

  protected next(): void {
    if (!this.canProceed()) {
      this.tools.revealErrors(this.form);
      return;
    }

    this.store.saveTradeLicence().subscribe({
      next: () => this.tools.goNext(),
      error: (failure: unknown) => void this.onSaveFailed(toApiProblem(failure)),
    });
  }

  private async onSaveFailed(problem: ApiProblem): Promise<void> {
    if (problem.code !== 'Application.DuplicateLicence') {
      setServerErrors(this.form, problem.fieldErrors);
      const message = problemMessage(problem);
      this.toasts.error(message.key, message.params);
      return;
    }

    const reference = problemString(problem, 'existingReference') ?? '';
    const existingId = problemString(problem, 'existingApplicationId');
    const existingStatus = problemString(problem, 'existingStatus');
    const canResume = problem.extensions['canResume'] === true;
    this.audit.log('licence.duplicate.found', { existingReference: reference, existingStatus, canResume }, this.store.id());

    const choice = await this.dialogs.choose<'dashboard' | 'resume'>({
      title: { key: 'duplicate.title' },
      message: {
        key: canResume ? 'duplicate.messageDraft' : 'duplicate.messageSubmitted',
        params: { reference, status: existingStatus ?? '' },
      },
      tone: 'warning',
      actions: canResume
        ? [
            { label: 'duplicate.backToDashboard', value: 'dashboard', kind: 'secondary' },
            { label: 'duplicate.resume', value: 'resume', kind: 'primary' },
          ]
        : [{ label: 'duplicate.backToDashboard', value: 'dashboard', kind: 'primary' }],
    });

    if (choice === 'resume' && existingId) void this.router.navigate(['/onboarding', existingId]);
    else if (choice === 'dashboard') void this.router.navigate(['/']);
  }
}
