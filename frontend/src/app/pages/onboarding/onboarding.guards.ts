import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ReferenceDataService } from '../../_services/reference-data.service';
import { ToastService } from '../../core/toast/toast.service';
import { OnboardingStore } from './onboarding.store';
import { isEditable, resumeStep, stepSlug } from './wizard-steps';

export const referenceDataGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(ReferenceDataService)
    .load()
    .pipe(
      map(() => true),
      catchError(() => of(router.createUrlTree(['/']))),
    );
};

export const newApplicationGuard: CanActivateFn = () => {
  const store = inject(OnboardingStore);
  if (store.application()) store.reset();
  return true;
};

export const applicationGuard: CanActivateFn = (route) => {
  const store = inject(OnboardingStore);
  const router = inject(Router);
  const toasts = inject(ToastService);
  const id = route.paramMap.get('id') ?? '';

  if (store.id() === id) return true;

  return store.load(id).pipe(
    map((application) => {
      if (isEditable(application)) return true;
      toasts.info('wizard.notEditable', { reference: application.reference });
      return router.createUrlTree(['/']);
    }),
    catchError(() => {
      toasts.error('apiErrors.Application.NotFound');
      return of(router.createUrlTree(['/']));
    }),
  );
};

export const stepGuard: CanActivateFn = (route) => {
  const store = inject(OnboardingStore);
  const router = inject(Router);
  const application = store.application();
  const step = Number(route.data['step']);

  if (!application) return router.createUrlTree(['/onboarding/new']);

  const target = store.consumeFreshEntry() ? resumeStep(application) : Math.min(step, store.furthestStep());
  return target === step ? true : router.createUrlTree(['/onboarding', application.id, stepSlug(target)]);
};

export const resumeGuard: CanActivateFn = () => {
  const store = inject(OnboardingStore);
  const router = inject(Router);
  const application = store.application();
  if (!application) return router.createUrlTree(['/']);

  store.consumeFreshEntry();
  return router.createUrlTree(['/onboarding', application.id, stepSlug(resumeStep(application))]);
};
