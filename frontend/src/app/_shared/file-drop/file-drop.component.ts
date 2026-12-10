import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, input, output, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { describeKinds } from '../../_utils/file-check';

@Component({
  selector: 'app-file-drop',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="file-drop" [class.file-drop-active]="dragging()" [class.file-drop-compact]="compact()" [class.file-drop-invalid]="invalid()"
         (dragover)="onDragOver($event)" (dragleave)="dragging.set(false)" (drop)="onDrop($event)">
      @if (!compact()) {
        <i class="bi bi-cloud-arrow-up file-drop-icon" aria-hidden="true"></i>
        <p class="mb-1">{{ 'files.dropHere' | translate }}</p>
      }
      <button type="button" class="btn btn-outline-primary btn-sm" [id]="controlId()" [disabled]="disabled()" (click)="input.click()"
              [attr.aria-describedby]="describedBy()" [attr.aria-label]="buttonLabel() | translate">
        <i class="bi bi-folder2-open me-1" aria-hidden="true"></i>{{ buttonText() | translate }}
      </button>
      <p class="file-drop-rules mb-0">{{ 'files.rules' | translate: { kinds: kinds(), kindsAr: kindsAr(), max: maxSizeMb() } }}</p>
      <input #input type="file" class="visually-hidden" tabindex="-1" aria-hidden="true"
             [accept]="accept().join(',')" (change)="onPicked(input)" />
    </div>
  `,
})
export class FileDropComponent {
  readonly accept = input.required<readonly string[]>();
  readonly maxSizeMb = input.required<number>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly compact = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly buttonText = input('files.browse');
  readonly buttonLabel = input('files.browse');
  readonly describedBy = input<string | null>(null);
  readonly controlId = input<string | null>(null);
  readonly fileSelected = output<File>();

  protected readonly dragging = signal(false);
  protected readonly kinds = computed(() => describeKinds(this.accept()));
  protected readonly kindsAr = computed(() => describeKinds(this.accept(), 'ar'));
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');

  open(): void {
    this.inputRef().nativeElement.click();
  }

  protected onDragOver(event: DragEvent): void {
    if (this.disabled()) return;
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files.item(0);
    if (file && !this.disabled()) this.fileSelected.emit(file);
  }

  protected onPicked(input: HTMLInputElement): void {
    const file = input.files?.item(0);
    if (file) this.fileSelected.emit(file);
    input.value = '';
  }
}
