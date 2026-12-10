import { ElementRef, Injector, afterNextRender, inject } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TranslateService } from '@ngx-translate/core';
import { OnboardingStore } from './onboarding.store';
import { WIZARD_STEPS, stepSlug } from './wizard-steps';

export function injectStepTools(step: number) {
  const injector = inject(Injector);
  const host = inject<ElementRef<HTMLElement>>(ElementRef);
  const announcer = inject(LiveAnnouncer);
  const translate = inject(TranslateService);
  const router = inject(Router);
  const route = inject(ActivatedRoute);
  const store = inject(OnboardingStore);

  const returnsToReview = route.snapshot.queryParamMap.get('returnTo') === 'review';

  const focus = (selector: string) =>
    afterNextRender(() => host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), { injector });

  focus('h2');

  return {
    returnsToReview,
    nextLabel: returnsToReview ? 'common.saveAndReturn' : step === WIZARD_STEPS.length ? 'review.submit' : 'common.saveAndContinue',

    revealErrors(form?: AbstractControl, messageKey = 'validation.fixErrors'): void {
      form?.markAllAsTouched();
      announcer.announce(translate.instant(messageKey), 'assertive');
      focus('[aria-invalid="true"], .is-invalid, [data-error-summary]');
    },

    announce(key: string, params?: Record<string, string | number>): void {
      announcer.announce(translate.instant(key, params));
    },

    goNext(): void {
      const id = store.id();
      const target = returnsToReview ? 'review' : stepSlug(step + 1);
      void router.navigate(['/onboarding', id, target]);
    },

    goBack(): void {
      if (step === 1) void router.navigate(['/']);
      else void router.navigate(['/onboarding', store.id(), stepSlug(step - 1)]);
    },
  };
}
