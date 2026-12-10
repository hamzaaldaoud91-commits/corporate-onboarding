import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { DocumentRequirement } from '../../../../_models/reference-data.models';
import { UploadedDocument } from '../../../../_models/document.models';
import { injectFileUpload } from '../../../../_hooks/inject-file-upload';
import { AuditService } from '../../../../_services/audit.service';
import { DocumentsService } from '../../../../_services/documents.service';
import { ConfirmDialogService } from '../../../../_shared/confirm-dialog/confirm-dialog.service';
import { FileDropComponent } from '../../../../_shared/file-drop/file-drop.component';
import { UploadStatusComponent } from '../../../../_shared/upload-status/upload-status.component';
import { problemMessage, toApiProblem } from '../../../../core/http/api-problem';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ToastService } from '../../../../core/toast/toast.service';

type ItemState = 'missing' | 'checking' | 'uploading' | 'uploaded' | 'invalid' | 'failed';

@Component({
  selector: 'app-document-item',
  imports: [TranslatePipe, FileDropComponent, UploadStatusComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'listitem', class: 'document-item', '[attr.data-testid]': "'document-' + requirement().code" },
  template: `
      <div class="document-head">
        <div>
          <p class="document-name mb-0" [id]="nameId()">{{ language.nameOf(requirement()) }}</p>
        </div>
        <span class="doc-status" [class]="'doc-status doc-status-' + state()" role="status">
          {{ 'documents.status.' + state() | translate: { progress: upload.progress() } }}
        </span>
      </div>
      <app-file-drop compact [accept]="requirement().acceptedExtensions" [maxSizeMb]="requirement().maxSizeMb"
                     [disabled]="busy()" [describedBy]="nameId()"
                     [buttonText]="document() ? 'files.replace' : 'files.upload'"
                     [buttonLabel]="document() ? 'files.replace' : 'files.upload'"
                     (fileSelected)="upload.select($event)" />
      <app-upload-status [upload]="upload" [saved]="document()" [removable]="!removing()" (remove)="remove()" />
  `,
})
export class DocumentItemComponent {
  readonly requirement = input.required<DocumentRequirement>();
  readonly document = input<UploadedDocument | null>(null);
  readonly applicationId = input.required<string>();
  readonly saved = output<UploadedDocument>();
  readonly removed = output<string>();
  readonly busyChange = output<boolean>();

  protected readonly language = inject(LanguageService);
  private readonly documents = inject(DocumentsService);
  private readonly dialogs = inject(ConfirmDialogService);
  private readonly audit = inject(AuditService);
  private readonly toasts = inject(ToastService);

  protected readonly removing = signal(false);
  protected readonly nameId = computed(() => `document-${this.requirement().code}`);

  protected readonly upload = injectFileUpload<UploadedDocument>({
    accept: () => this.requirement().acceptedExtensions,
    maxSizeMb: () => this.requirement().maxSizeMb,
    upload: (file) => this.documents.upload(this.applicationId(), this.requirement().code, file),
    onUploaded: (document) => this.saved.emit(document),
    audit: { documentType: () => this.requirement().code, applicationId: () => this.applicationId() },
  });

  protected readonly busy = computed(() => ['checking', 'uploading'].includes(this.upload.status()) || this.removing());

  protected readonly state = computed<ItemState>(() => {
    const status = this.upload.status();
    if (status === 'checking' || status === 'uploading' || status === 'invalid' || status === 'failed') return status;
    return this.document() ? 'uploaded' : 'missing';
  });

  constructor() {
    effect(() => this.busyChange.emit(this.busy()));
  }

  protected async remove(): Promise<void> {
    const document = this.document();
    if (!document) return;

    const confirmed = await this.dialogs.confirm('documents.removeTitle', 'documents.removeMessage', 'common.remove', {
      name: document.fileName,
    });
    if (!confirmed) return;

    this.removing.set(true);
    this.documents.remove(this.applicationId(), this.requirement().code).subscribe({
      next: () => {
        this.removing.set(false);
        this.upload.reset();
        this.audit.log('file.removed', { documentType: this.requirement().code, fileName: document.fileName }, this.applicationId());
        this.removed.emit(this.requirement().code);
      },
      error: (failure: unknown) => {
        this.removing.set(false);
        const message = problemMessage(toApiProblem(failure));
        this.toasts.error(message.key, message.params);
      },
    });
  }
}
