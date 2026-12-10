import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApplicationStatus } from '../../_models/application.models';

@Component({
  selector: 'app-status-badge',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="status-badge" [class]="'status-badge status-' + status().toLowerCase()">
      <i class="bi" [class]="'bi ' + icon()" aria-hidden="true"></i>
      {{ 'status.' + status() | translate }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<ApplicationStatus>();

  protected readonly icon = computed(() => {
    switch (this.status()) {
      case 'Draft':
        return 'bi-pencil-square';
      case 'Submitted':
        return 'bi-send-check';
      case 'Approved':
        return 'bi-check-circle';
      case 'Rejected':
        return 'bi-x-circle';
    }
  });
}
