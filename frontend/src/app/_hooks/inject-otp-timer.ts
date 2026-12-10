import { DestroyRef, Signal, computed, inject, signal } from '@angular/core';

export interface OtpTimer {
  start(expiresInSeconds: number, resendInSeconds: number): void;
  stop(): void;
  readonly remaining: Signal<number>;
  readonly remainingLabel: Signal<string>;
  readonly expired: Signal<boolean>;
  readonly resendIn: Signal<number>;
  readonly canResend: Signal<boolean>;
}

export function injectOtpTimer(): OtpTimer {
  const destroyRef = inject(DestroyRef);
  const now = signal(Date.now());
  const expiresAt = signal<number | null>(null);
  const resendAt = signal<number | null>(null);
  let handle: ReturnType<typeof setInterval> | null = null;

  const stopTicking = () => {
    if (handle !== null) {
      clearInterval(handle);
      handle = null;
    }
  };

  const secondsUntil = (moment: number | null) => (moment === null ? 0 : Math.max(0, Math.ceil((moment - now()) / 1000)));

  const remaining = computed(() => secondsUntil(expiresAt()));
  const resendIn = computed(() => secondsUntil(resendAt()));

  const tick = () => {
    now.set(Date.now());
    if (remaining() === 0 && resendIn() === 0) stopTicking();
  };

  destroyRef.onDestroy(stopTicking);

  return {
    start(expiresInSeconds: number, resendInSeconds: number) {
      stopTicking();
      const started = Date.now();
      now.set(started);
      expiresAt.set(started + expiresInSeconds * 1000);
      resendAt.set(started + resendInSeconds * 1000);
      handle = setInterval(tick, 1000);
    },
    stop() {
      stopTicking();
      expiresAt.set(null);
      resendAt.set(null);
    },
    remaining,
    remainingLabel: computed(() => {
      const seconds = remaining();
      return `${Math.floor(seconds / 60)}:${`${seconds % 60}`.padStart(2, '0')}`;
    }),
    expired: computed(() => expiresAt() !== null && remaining() === 0),
    resendIn,
    canResend: computed(() => resendIn() === 0),
  };
}
