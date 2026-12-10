import { HttpEvent, HttpEventType } from '@angular/common/http';
import { DestroyRef, Signal, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { UiMessage } from '../_models/ui-message.models';
import { AuditService } from '../_services/audit.service';
import { checkFile } from '../_utils/file-check';
import { problemMessage, toApiProblem } from '../core/http/api-problem';

export type UploadStatus = 'idle' | 'checking' | 'uploading' | 'uploaded' | 'invalid' | 'failed';

export interface FileUploadOptions<T> {
  accept: () => readonly string[];
  maxSizeMb: () => number;
  upload: (file: File) => Observable<HttpEvent<T>>;
  onUploaded?: (result: T, file: File) => void;
  audit: { documentType: () => string; applicationId: () => string | null };
}

export interface FileUpload<T> {
  readonly status: Signal<UploadStatus>;
  readonly progress: Signal<number>;
  readonly error: Signal<UiMessage | null>;
  readonly file: Signal<File | null>;
  readonly result: Signal<T | null>;
  select(file: File): Promise<void>;
  retry(): void;
  cancel(): void;
  reset(): void;
}

export function injectFileUpload<T>(options: FileUploadOptions<T>): FileUpload<T> {
  const audit = inject(AuditService);
  const status = signal<UploadStatus>('idle');
  const progress = signal(0);
  const error = signal<UiMessage | null>(null);
  const file = signal<File | null>(null);
  const result = signal<T | null>(null);
  let subscription: Subscription | null = null;

  const auditDetails = (selected: File) => ({
    documentType: options.audit.documentType(),
    fileName: selected.name,
    sizeBytes: selected.size,
  });

  const start = (selected: File) => {
    subscription?.unsubscribe();
    status.set('uploading');
    progress.set(0);
    error.set(null);

    subscription = options.upload(selected).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          progress.set(Math.round((event.loaded / event.total) * 100));
        } else if (event.type === HttpEventType.Response && event.body) {
          progress.set(100);
          result.set(event.body);
          status.set('uploaded');
          audit.log('file.uploaded', auditDetails(selected), options.audit.applicationId());
          options.onUploaded?.(event.body, selected);
        }
      },
      error: (failure: unknown) => {
        const problem = toApiProblem(failure);
        status.set(problem.status === 400 ? 'invalid' : 'failed');
        error.set(problemMessage(problem));
        audit.log('file.upload.failed', { ...auditDetails(selected), status: problem.status }, options.audit.applicationId());
      },
    });
  };

  const cancel = () => {
    subscription?.unsubscribe();
    subscription = null;
    if (status() === 'uploading') status.set('idle');
  };

  inject(DestroyRef).onDestroy(cancel);

  return {
    status,
    progress,
    error,
    file,
    result,
    async select(selected: File) {
      cancel();
      file.set(selected);
      result.set(null);
      error.set(null);
      status.set('checking');

      const problem = await checkFile(selected, options.accept(), options.maxSizeMb());
      if (problem) {
        status.set('invalid');
        error.set(problem);
        audit.log('file.rejected', { ...auditDetails(selected), reason: problem.key }, options.audit.applicationId());
        return;
      }
      start(selected);
    },
    retry() {
      const selected = file();
      if (selected) start(selected);
    },
    cancel,
    reset() {
      cancel();
      status.set('idle');
      progress.set(0);
      error.set(null);
      file.set(null);
      result.set(null);
    },
  };
}
