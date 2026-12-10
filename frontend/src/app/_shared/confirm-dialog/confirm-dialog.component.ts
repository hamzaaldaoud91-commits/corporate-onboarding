import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { UiMessage } from '../../_models/ui-message.models';

export interface DialogAction<T> {
  label: string;
  value: T;
  kind?: 'primary' | 'secondary' | 'danger';
}

export interface ConfirmDialogData<T> {
  title: UiMessage;
  message: UiMessage;
  actions: DialogAction<T>[];
  tone?: 'info' | 'warning';
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-dialog" role="document">
      <div class="app-dialog-header">
        <h2 class="h5 mb-0" id="confirm-dialog-title">
          @if (data.tone === 'warning') {
            <i class="bi bi-exclamation-triangle text-warning me-2" aria-hidden="true"></i>
          }
          {{ data.title.key | translate: data.title.params }}
        </h2>
        <button type="button" class="btn-close" [attr.aria-label]="'common.close' | translate" (click)="close()"></button>
      </div>
      <div class="app-dialog-body" id="confirm-dialog-message">
        <p class="mb-0">{{ data.message.key | translate: data.message.params }}</p>
      </div>
      <div class="app-dialog-footer">
        @for (action of data.actions; track action.label) {
          <button type="button" class="btn"
                  [class.btn-primary]="(action.kind ?? 'secondary') === 'primary'"
                  [class.btn-outline-secondary]="(action.kind ?? 'secondary') === 'secondary'"
                  [class.btn-danger]="action.kind === 'danger'"
                  (click)="close(action.value)">
            {{ action.label | translate }}
          </button>
        }
      </div>
    </div>
  `,
})
export class ConfirmDialogComponent<T> {
  protected readonly data = inject<ConfirmDialogData<T>>(DIALOG_DATA);
  private readonly dialogRef = inject<DialogRef<T>>(DialogRef);

  protected close(value?: T): void {
    this.dialogRef.close(value);
  }
}
