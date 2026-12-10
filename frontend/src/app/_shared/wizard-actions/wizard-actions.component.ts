import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-wizard-actions',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wizard-actions">
      @if (showBack()) {
        <button type="button" class="btn btn-outline-secondary" [disabled]="busy()" (click)="back.emit()">
          <i class="bi bi-arrow-left me-1 flip-rtl" aria-hidden="true"></i>{{ backLabel() | translate }}
        </button>
      } @else {
        <span></span>
      }
      <button type="button" class="btn btn-primary" data-testid="next"
              [class.btn-blocked]="blocked()" [attr.aria-disabled]="blocked() || busy() ? 'true' : null"
              [attr.aria-busy]="busy() ? 'true' : null" (click)="onNext()">
        @if (busy()) {
          <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
        }
        {{ nextLabel() | translate }}
        @if (!busy()) {
          <i class="bi bi-arrow-right ms-1 flip-rtl" aria-hidden="true"></i>
        }
      </button>
    </div>
  `,
})
export class WizardActionsComponent {
  readonly blocked = input(false, { transform: booleanAttribute });
  readonly busy = input(false, { transform: booleanAttribute });
  readonly showBack = input(true, { transform: booleanAttribute });
  readonly backLabel = input('common.back');
  readonly nextLabel = input('common.saveAndContinue');

  readonly back = output<void>();
  readonly next = output<void>();

  protected onNext(): void {
    if (!this.busy()) this.next.emit();
  }
}
