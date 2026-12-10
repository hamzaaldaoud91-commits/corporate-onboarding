import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { UploadedDocument } from '../../_models/document.models';
import { FileUpload } from '../../_hooks/inject-file-upload';
import { formatFileSize } from '../../_utils/file-check';

@Component({
  selector: 'app-upload-status',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (upload().status()) {
      @case ('checking') {
        <p class="upload-line text-body-secondary mb-0" role="status">
          <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>{{ 'files.checking' | translate }}
        </p>
      }
      @case ('uploading') {
        <div class="upload-line" role="status">
          <span class="text-truncate">{{ upload().file()?.name }}</span>
          <div class="progress flex-grow-1" role="progressbar" [attr.aria-valuenow]="upload().progress()" aria-valuemin="0"
               aria-valuemax="100" [attr.aria-label]="'files.uploading' | translate">
            <div class="progress-bar progress-bar-striped progress-bar-animated" [style.width.%]="upload().progress()"></div>
          </div>
          <span class="small">{{ upload().progress() }}%</span>
          <button type="button" class="btn btn-link btn-sm" (click)="upload().cancel()">{{ 'common.cancel' | translate }}</button>
        </div>
      }
      @case ('invalid') {
        <p class="upload-line text-danger mb-0" role="alert">
          <i class="bi bi-x-octagon me-2" aria-hidden="true"></i>
          <span>{{ upload().file()?.name }} — {{ upload().error()?.key ?? '' | translate: upload().error()?.params }}</span>
        </p>
      }
      @case ('failed') {
        <div class="upload-line text-danger" role="alert">
          <i class="bi bi-exclamation-triangle me-2" aria-hidden="true"></i>
          <span class="flex-grow-1">{{ upload().error()?.key ?? '' | translate: upload().error()?.params }}</span>
          <button type="button" class="btn btn-outline-danger btn-sm" (click)="upload().retry()">
            <i class="bi bi-arrow-clockwise me-1" aria-hidden="true"></i>{{ 'common.retry' | translate }}
          </button>
        </div>
      }
    }
    @if (showSaved() && saved(); as document) {
      <div class="upload-line upload-saved">
        <i class="bi bi-file-earmark-check text-success me-2" aria-hidden="true"></i>
        <span class="text-truncate" data-testid="uploaded-file">{{ document.fileName }}</span>
        <span class="small text-body-secondary" dir="ltr">{{ size() }}</span>
        @if (removable()) {
          <button type="button" class="btn btn-link btn-sm text-danger" (click)="remove.emit()">
            {{ 'common.remove' | translate }}
          </button>
        }
      </div>
    }
  `,
})
export class UploadStatusComponent<T> {
  readonly upload = input.required<FileUpload<T>>();
  readonly saved = input<UploadedDocument | null>(null);
  readonly removable = input(false);
  readonly remove = output<void>();

  protected readonly showSaved = computed(() => ['idle', 'uploaded'].includes(this.upload().status()));
  protected readonly size = computed(() => formatFileSize(this.saved()?.sizeBytes ?? 0));
}
