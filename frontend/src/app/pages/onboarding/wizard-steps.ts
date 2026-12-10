import { Application } from '../../_models/application.models';

export interface WizardStep {
  number: number;
  slug: string;
  label: string;
}

export const WIZARD_STEPS: readonly WizardStep[] = [
  { number: 1, slug: 'lead', label: 'wizard.steps.lead' },
  { number: 2, slug: 'trade-licence', label: 'wizard.steps.tradeLicence' },
  { number: 3, slug: 'company', label: 'wizard.steps.company' },
  { number: 4, slug: 'stakeholders', label: 'wizard.steps.stakeholders' },
  { number: 5, slug: 'documents', label: 'wizard.steps.documents' },
  { number: 6, slug: 'review', label: 'wizard.steps.review' },
];

export function stepSlug(step: number): string {
  return WIZARD_STEPS[Math.min(Math.max(step, 1), WIZARD_STEPS.length) - 1].slug;
}

export function resumeStep(application: Pick<Application, 'lastCompletedStep'>): number {
  return Math.min(Math.max(application.lastCompletedStep, 1), WIZARD_STEPS.length);
}

export function furthestStep(application: Pick<Application, 'lastCompletedStep'> | null): number {
  return Math.min((application?.lastCompletedStep ?? 0) + 1, WIZARD_STEPS.length);
}

export function isEditable(application: Pick<Application, 'status'>): boolean {
  return application.status === null || application.status === 'Draft';
}
