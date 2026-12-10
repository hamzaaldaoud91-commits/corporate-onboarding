import { ChangeDetectionStrategy, Component, ElementRef, computed, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

export interface MultiSelectOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-multi-select',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MultiSelectComponent), multi: true }],
  host: { '(keydown.escape)': 'close(true)', '(focusout)': 'onFocusOut($event)' },
  template: `
    <button type="button" class="form-select multi-select-trigger text-start" [id]="inputId()"
            [attr.aria-expanded]="open()" [attr.aria-controls]="panelId" [attr.aria-describedby]="describedBy()"
            [attr.aria-invalid]="invalid() ? 'true' : null" [class.is-invalid]="invalid()" [disabled]="disabled()"
            (click)="toggle()" (blur)="touched()">
      @if (selected().length === 0) {
        <span class="text-body-secondary">{{ placeholder() | translate }}</span>
      } @else {
        <span class="multi-select-chips">
          @for (option of selectedOptions(); track option.value) {
            <span class="badge text-bg-primary">{{ option.value }}</span>
          }
        </span>
      }
    </button>
    @if (open()) {
      <fieldset class="multi-select-panel" [id]="panelId">
        <legend class="visually-hidden">{{ legend() | translate }}</legend>
        @for (option of options(); track option.value) {
          <div class="form-check">
            <input class="form-check-input" type="checkbox" [id]="panelId + '-' + option.value"
                   [checked]="selected().includes(option.value)" (change)="toggleValue(option.value)" />
            <label class="form-check-label" [for]="panelId + '-' + option.value">
              <strong>{{ option.value }}</strong> · {{ option.label }}
            </label>
          </div>
        }
      </fieldset>
    }
  `,
})
export class MultiSelectComponent implements ControlValueAccessor {
  readonly options = input.required<readonly MultiSelectOption[]>();
  readonly inputId = input.required<string>();
  readonly describedBy = input<string | null>(null);
  readonly invalid = input(false);
  readonly placeholder = input('common.select');
  readonly legend = input('common.select');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly panelId = `multi-select-${Math.random().toString(36).slice(2, 9)}`;
  protected readonly open = signal(false);
  protected readonly disabled = signal(false);
  protected readonly selected = signal<readonly string[]>([]);
  protected readonly selectedOptions = computed(() => this.options().filter((option) => this.selected().includes(option.value)));

  private onChange: (value: string[]) => void = () => undefined;
  protected touched: () => void = () => undefined;

  writeValue(value: string[] | null): void {
    this.selected.set(value ?? []);
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected toggle(): void {
    this.open.update((open) => !open);
  }

  protected close(focusTrigger = false): void {
    if (!this.open()) return;
    this.open.set(false);
    this.touched();
    if (focusTrigger) this.host.nativeElement.querySelector('button')?.focus();
  }

  protected toggleValue(value: string): void {
    const current = this.selected();
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : this.options().map((option) => option.value).filter((item) => item === value || current.includes(item));
    this.selected.set(next);
    this.onChange([...next]);
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !this.host.nativeElement.contains(next)) this.close();
  }
}
