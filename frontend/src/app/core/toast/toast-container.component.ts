import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="app-toast" [class]="'app-toast app-toast-' + toast.tone" [attr.role]="toast.tone === 'error' ? 'alert' : 'status'">
          <i class="bi" [class.bi-check-circle-fill]="toast.tone === 'success'" [class.bi-info-circle-fill]="toast.tone === 'info'"
             [class.bi-exclamation-triangle-fill]="toast.tone === 'error'" aria-hidden="true"></i>
          <span class="flex-grow-1">{{ toast.key | translate: toast.params }}</span>
          <button type="button" class="btn-close btn-close-sm" [attr.aria-label]="'common.dismiss' | translate"
                  (click)="toasts.dismiss(toast.id)"></button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);
}
