import { Injectable, inject } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog.component';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialog = inject(Dialog);

  choose<T>(data: ConfirmDialogData<T>): Promise<T | undefined> {
    const ref = this.dialog.open<T, ConfirmDialogData<T>>(ConfirmDialogComponent<T>, {
      data,
      ariaLabelledBy: 'confirm-dialog-title',
      ariaDescribedBy: 'confirm-dialog-message',
      panelClass: 'app-dialog-panel',
      backdropClass: 'app-dialog-backdrop',
    });
    return firstValueFrom(ref.closed);
  }

  async confirm(title: string, message: string, confirmLabel: string, params?: Record<string, string | number>): Promise<boolean> {
    const answer = await this.choose<boolean>({
      title: { key: title, params },
      message: { key: message, params },
      tone: 'warning',
      actions: [
        { label: 'common.cancel', value: false, kind: 'secondary' },
        { label: confirmLabel, value: true, kind: 'danger' },
      ],
    });
    return answer === true;
  }
}
