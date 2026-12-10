import { TestBed } from '@angular/core/testing';
import { injectOtpTimer } from './inject-otp-timer';

describe('injectOtpTimer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('counts down to expiry and allows a new code after the cooldown', () => {
    const timer = TestBed.runInInjectionContext(() => injectOtpTimer());
    timer.start(60, 30);

    expect(timer.remaining()).toBe(60);
    expect(timer.remainingLabel()).toBe('1:00');
    expect(timer.canResend()).toBe(false);

    vi.advanceTimersByTime(30_000);
    expect(timer.remainingLabel()).toBe('0:30');
    expect(timer.canResend()).toBe(true);
    expect(timer.expired()).toBe(false);

    vi.advanceTimersByTime(30_000);
    expect(timer.remaining()).toBe(0);
    expect(timer.expired()).toBe(true);
  });

  it('is neither running nor expired before a code is sent, or after stop', () => {
    const timer = TestBed.runInInjectionContext(() => injectOtpTimer());
    expect(timer.expired()).toBe(false);

    timer.start(60, 30);
    timer.stop();
    vi.advanceTimersByTime(120_000);
    expect(timer.expired()).toBe(false);
    expect(timer.canResend()).toBe(true);
  });
});
