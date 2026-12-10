import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, map, startWith } from 'rxjs';
import { StatusBadgeComponent } from '../../../_shared/status-badge/status-badge.component';
import { OnboardingStore } from '../onboarding.store';
import { WIZARD_STEPS } from '../wizard-steps';

@Component({
  selector: 'app-wizard-shell',
  imports: [RouterOutlet, RouterLink, TranslatePipe, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wizard-shell.component.html',
  styleUrl: './wizard-shell.component.css',
})
export class WizardShellComponent {
  protected readonly store = inject(OnboardingStore);
  private readonly router = inject(Router);

  protected readonly steps = WIZARD_STEPS;

  protected readonly currentStep = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => stepOf(this.router.routerState.snapshot.root)),
    ),
    { initialValue: 1 },
  );

  protected readonly current = computed(() => WIZARD_STEPS[this.currentStep() - 1]);

  protected stepState(step: number): 'done' | 'current' | 'open' | 'locked' {
    if (step === this.currentStep()) return 'current';
    const application = this.store.application();
    if (application && step <= application.lastCompletedStep) return 'done';
    return step <= this.store.furthestStep() ? 'open' : 'locked';
  }
}

function stepOf(snapshot: ActivatedRouteSnapshot): number {
  let route: ActivatedRouteSnapshot | null = snapshot;
  let step = 1;
  while (route) {
    const value: unknown = route.data['step'];
    if (typeof value === 'number') step = value;
    route = route.firstChild;
  }
  return step;
}
