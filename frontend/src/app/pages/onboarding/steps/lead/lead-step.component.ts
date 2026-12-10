import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { FieldControlDirective, FormFieldComponent } from '../../../../_shared/form-field/form-field.component';
import { WizardActionsComponent } from '../../../../_shared/wizard-actions/wizard-actions.component';
import { leadSchema } from '../../../../_validation/lead.schema';
import { Patterns } from '../../../../_validation/patterns';
import { setServerErrors } from '../../../../_validation/zod-form';
import { problemMessage, toApiProblem } from '../../../../core/http/api-problem';
import { ToastService } from '../../../../core/toast/toast.service';
import { OnboardingStore, Verification } from '../../onboarding.store';
import { injectStepTools } from '../../step-tools';
import { OtpVerificationComponent } from './otp-verification.component';

@Component({
  selector: 'app-lead-step',
  imports: [ReactiveFormsModule, TranslatePipe, FormFieldComponent, FieldControlDirective, WizardActionsComponent, OtpVerificationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lead-step.component.html',
})
export class LeadStepComponent {
  protected readonly store = inject(OnboardingStore);
  private readonly toasts = inject(ToastService);
  protected readonly tools = injectStepTools(1);
  protected readonly form = this.store.leadForm;

  private readonly value = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });
  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly attempted = signal(false);

  protected readonly mobile = computed(() => this.value().mobile.trim());
  protected readonly email = computed(() => this.value().email.trim().toLowerCase());
  protected readonly mobileValid = computed(() => Patterns.uaeMobile.test(this.mobile()));
  protected readonly emailValid = computed(() => leadSchema.shape.email.safeParse(this.value().email).success);
  protected readonly mobileVerified = computed(() => this.store.mobileVerification()?.target === this.mobile());
  protected readonly emailVerified = computed(() => this.store.emailVerification()?.target === this.email());
  protected readonly canProceed = computed(() => this.status() === 'VALID' && this.mobileVerified() && this.emailVerified());

  protected onlyDigits(): void {
    const control = this.form.controls.mobile;
    const digits = control.value.replace(/\D/g, '').slice(0, 9);
    if (digits !== control.value) control.setValue(digits);
  }

  protected onMobileVerified(verification: Verification): void {
    this.store.mobileVerification.set(verification);
  }

  protected onEmailVerified(verification: Verification): void {
    this.store.emailVerification.set({ ...verification, target: verification.target.trim().toLowerCase() });
  }

  protected next(): void {
    if (!this.canProceed()) {
      this.attempted.set(true);
      this.tools.revealErrors(this.form);
      return;
    }

    this.store.saveLead().subscribe({
      next: () => this.tools.goNext(),
      error: (failure: unknown) => {
        const problem = toApiProblem(failure);
        if (problem.code === 'Application.MobileNotVerified') this.store.mobileVerification.set(null);
        if (problem.code === 'Application.EmailNotVerified') this.store.emailVerification.set(null);
        setServerErrors(this.form, problem.fieldErrors);
        const message = problemMessage(problem);
        this.toasts.error(message.key, message.params);
      },
    });
  }
}
