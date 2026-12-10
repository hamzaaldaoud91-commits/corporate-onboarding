import { Routes } from '@angular/router';
import { WizardShellComponent } from './wizard-shell/wizard-shell.component';
import { OnboardingStore } from './onboarding.store';
import {
  applicationGuard,
  newApplicationGuard,
  referenceDataGuard,
  resumeGuard,
  stepGuard,
} from './onboarding.guards';

const step = (number: number) => ({ data: { step: number }, canActivate: [stepGuard] });

export const ONBOARDING_ROUTES: Routes = [
  {
    path: '',
    component: WizardShellComponent,
    providers: [OnboardingStore],
    canActivate: [referenceDataGuard],
    children: [
      {
        path: 'new',
        canActivate: [newApplicationGuard],
        data: { step: 1 },
        loadComponent: () => import('./steps/lead/lead-step.component').then((m) => m.LeadStepComponent),
      },
      {
        path: ':id',
        canActivate: [applicationGuard],
        children: [
          { path: '', pathMatch: 'full', canActivate: [resumeGuard], children: [] },
          {
            path: 'lead',
            ...step(1),
            loadComponent: () => import('./steps/lead/lead-step.component').then((m) => m.LeadStepComponent),
          },
          {
            path: 'trade-licence',
            ...step(2),
            loadComponent: () =>
              import('./steps/trade-licence/trade-licence-step.component').then((m) => m.TradeLicenceStepComponent),
          },
          {
            path: 'company',
            ...step(3),
            loadComponent: () => import('./steps/company/company-step.component').then((m) => m.CompanyStepComponent),
          },
          {
            path: 'stakeholders',
            ...step(4),
            loadComponent: () =>
              import('./steps/stakeholders/stakeholders-step.component').then((m) => m.StakeholdersStepComponent),
          },
          {
            path: 'documents',
            ...step(5),
            loadComponent: () => import('./steps/documents/documents-step.component').then((m) => m.DocumentsStepComponent),
          },
          {
            path: 'review',
            ...step(6),
            loadComponent: () => import('./steps/review/review-step.component').then((m) => m.ReviewStepComponent),
          },
        ],
      },
    ],
  },
];
