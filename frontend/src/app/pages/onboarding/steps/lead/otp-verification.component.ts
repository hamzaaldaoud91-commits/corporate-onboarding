import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { OtpChallenge, OtpChannel } from '../../../../_models/otp.models';
import { UiMessage } from '../../../../_models/ui-message.models';
import { injectOtpTimer } from '../../../../_hooks/inject-otp-timer';
import { AuditService } from '../../../../_services/audit.service';
import { DemoService } from '../../../../_services/demo.service';
import { OtpService } from '../../../../_services/otp.service';
import { otpCodeSchema } from '../../../../_validation/lead.schema';
import { maskEmail, maskMobile } from '../../../../_utils/masking';
import { problemMessage, problemNumber, toApiProblem } from '../../../../core/http/api-problem';
import { Verification } from '../../onboarding.store';

let nextId = 0;

@Component({
  selector: 'app-otp-verification',
  imports: [ReactiveFormsModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './otp-verification.component.html',
})
export class OtpVerificationComponent {
  readonly channel = input.required<OtpChannel>();
  readonly target = input.required<string>();
  readonly targetValid = input(false, { transform: booleanAttribute });
  readonly enabled = input(true, { transform: booleanAttribute });
  readonly verified = input(false, { transform: booleanAttribute });
  readonly mobileToken = input<string | null>(null);
  readonly applicationId = input<string | null>(null);
  readonly verifiedChange = output<Verification>();

  private readonly otp = inject(OtpService);
  private readonly audit = inject(AuditService);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly translate = inject(TranslateService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly demo = inject(DemoService);
  protected readonly timer = injectOtpTimer();

  protected readonly codeId = `otp-code-${++nextId}`;
  protected readonly statusId = `${this.codeId}-status`;
  protected readonly code = new FormControl('', { nonNullable: true });

  protected readonly challenge = signal<OtpChallenge | null>(null);
  private readonly challengeTarget = signal<string | null>(null);
  protected readonly error = signal<UiMessage | null>(null);
  protected readonly locked = signal(false);
  protected readonly sending = signal(false);
  protected readonly verifying = signal(false);

  protected readonly canSend = computed(() => this.targetValid() && this.enabled() && !this.sending());
  protected readonly sendLabel = computed(() => (this.channel() === 'Mobile' ? 'otp.sendMobile' : 'otp.sendEmail'));
  protected readonly verifiedLabel = computed(() => (this.channel() === 'Mobile' ? 'otp.mobileVerified' : 'otp.emailVerified'));

  constructor() {
    effect(() => {
      const target = this.target();
      untracked(() => {
        const sentTo = this.challengeTarget();
        if (sentTo !== null && sentTo !== target) this.clear();
      });
    });

    effect(() => {
      if (this.timer.expired() && !this.verified()) {
        untracked(() => this.audit.log('otp.expired', { channel: this.channel(), target: this.masked() }, this.applicationId()));
      }
    });
  }

  protected send(): void {
    if (!this.canSend()) return;
    this.sending.set(true);
    this.error.set(null);

    this.otp
      .send({
        channel: this.channel(),
        target: this.target(),
        mobileVerificationToken: this.mobileToken(),
        applicationId: this.applicationId(),
      })
      .subscribe({
        next: (challenge) => {
          this.sending.set(false);
          this.challenge.set(challenge);
          this.challengeTarget.set(this.target());
          this.locked.set(false);
          this.code.reset('');
          this.code.enable();
          this.timer.start(challenge.expiresInSeconds, challenge.resendInSeconds);
          this.audit.log('otp.sent', { channel: this.channel(), target: challenge.maskedTarget }, this.applicationId());
          this.announcer.announce(this.translate.instant('otp.sentTo', { target: challenge.maskedTarget }));
          afterNextRender(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus(), {
            injector: this.injector,
          });
        },
        error: (failure: unknown) => {
          this.sending.set(false);
          this.error.set(problemMessage(toApiProblem(failure)));
        },
      });
  }

  protected verify(): void {
    const challenge = this.challenge();
    if (!challenge || this.verifying() || this.locked()) return;

    if (this.timer.expired()) {
      this.error.set({ key: 'apiErrors.Otp.Expired' });
      return;
    }

    const parsed = otpCodeSchema.safeParse(this.code.value);
    if (!parsed.success) {
      this.error.set({ key: parsed.error.issues[0].message });
      return;
    }

    this.verifying.set(true);
    this.otp.verify({ challengeId: challenge.challengeId, code: parsed.data }).subscribe({
      next: (verification) => {
        this.verifying.set(false);
        this.timer.stop();
        this.audit.log('otp.verify.succeeded', { channel: this.channel(), target: challenge.maskedTarget }, this.applicationId());
        this.announcer.announce(this.translate.instant(this.verifiedLabel()));
        this.verifiedChange.emit({ target: this.target(), token: verification.verificationToken });
        this.clear();
      },
      error: (failure: unknown) => {
        this.verifying.set(false);
        const problem = toApiProblem(failure);
        const attemptsRemaining = problemNumber(problem, 'attemptsRemaining');
        if (problem.code === 'Otp.MaxAttempts') {
          this.locked.set(true);
          this.code.disable();
        }
        this.error.set(problemMessage(problem));
        this.code.reset('');
        this.audit.log(
          'otp.verify.failed',
          { channel: this.channel(), target: challenge.maskedTarget, reason: problem.code, attemptsRemaining },
          this.applicationId(),
        );
      },
    });
  }

  private masked(): string {
    return this.channel() === 'Mobile' ? maskMobile(this.target()) : maskEmail(this.target());
  }

  private clear(): void {
    this.challenge.set(null);
    this.challengeTarget.set(null);
    this.error.set(null);
    this.locked.set(false);
    this.timer.stop();
  }
}
