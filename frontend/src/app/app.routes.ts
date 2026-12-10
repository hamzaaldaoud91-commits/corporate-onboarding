import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent, title: 'Corporate Onboarding' },
  {
    path: 'onboarding',
    title: 'Corporate Onboarding · Application',
    loadChildren: () => import('./pages/onboarding/onboarding.routes').then((m) => m.ONBOARDING_ROUTES),
  },
  {
    path: 'applications/:id/submitted',
    title: 'Corporate Onboarding · Submitted',
    loadComponent: () => import('./pages/submitted/submitted.component').then((m) => m.SubmittedComponent),
  },
  { path: '**', redirectTo: '' },
];
