import { Injectable, signal } from '@angular/core';
import { UiMessage } from '../../_models/ui-message.models';

export interface Toast extends UiMessage {
  id: number;
  tone: 'success' | 'info' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<readonly Toast[]>([]);

  success(key: string, params?: UiMessage['params']): void {
    this.show({ key, params, tone: 'success' });
  }

  info(key: string, params?: UiMessage['params']): void {
    this.show({ key, params, tone: 'info' });
  }

  error(key: string, params?: UiMessage['params']): void {
    this.show({ key, params, tone: 'error' }, 8000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }

  private show(toast: Omit<Toast, 'id'>, durationMs = 4000): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-2), { ...toast, id }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }
}
