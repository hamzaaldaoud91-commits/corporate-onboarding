import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription, merge } from 'rxjs';
import { zodErrorFor } from '../../_validation/zod-form';

let nextId = 0;

@Component({
  selector: 'app-form-field',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'app-form-field d-block' },
  template: `
    <div [class.form-check]="layout() === 'check'">
      @if (layout() === 'stacked') {
        <label class="form-label" [attr.for]="controlId" [id]="labelId">
          {{ label() | translate }}
          @if (required()) {
            <span class="required-mark" aria-hidden="true">*</span>
          } @else if (showOptional()) {
            <span class="optional-mark">({{ 'common.optional' | translate }})</span>
          }
        </label>
      }
      <ng-content />
      @if (layout() === 'check') {
        <label class="form-check-label" [attr.for]="controlId" [id]="labelId">
          {{ label() | translate }}
          @if (required()) {
            <span class="required-mark" aria-hidden="true">*</span>
          }
        </label>
      }
    </div>
    @if (hint()) {
      <div class="form-text" [id]="hintId">{{ hint()! | translate }}</div>
    }
    <div class="invalid-feedback" [class.d-block]="error()" [id]="errorId" aria-live="polite">
      @if (error(); as message) {
        <i class="bi bi-exclamation-circle me-1" aria-hidden="true"></i>{{ message | translate }}
      }
    </div>
  `,
})
export class FormFieldComponent {
  readonly label = input.required<string>();
  readonly control = input.required<AbstractControl>();
  readonly hint = input<string>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly showOptional = input(false, { transform: booleanAttribute });
  readonly layout = input<'stacked' | 'check'>('stacked');

  readonly controlId = `field-${++nextId}`;
  readonly labelId = `${this.controlId}-label`;
  readonly hintId = `${this.controlId}-hint`;
  readonly errorId = `${this.controlId}-error`;

  private readonly version = signal(0);

  readonly error = computed(() => {
    this.version();
    const control = this.control();
    return control.touched ? zodErrorFor(control) : null;
  });

  readonly describedBy = computed(() => {
    const ids = [this.hint() ? this.hintId : null, this.error() ? this.errorId : null].filter((id) => id !== null);
    return ids.length ? ids.join(' ') : null;
  });

  constructor() {
    let subscription: Subscription | null = null;
    inject(DestroyRef).onDestroy(() => subscription?.unsubscribe());

    effect(() => {
      const control = this.control();
      subscription?.unsubscribe();
      subscription = merge(control.events, control.root.events).subscribe(() => this.version.update((v) => v + 1));
    });
  }
}

@Directive({
  selector: '[appFieldControl]',
  host: {
    '[id]': 'field.controlId',
    '[attr.aria-describedby]': 'field.describedBy()',
    '[attr.aria-invalid]': 'field.error() ? "true" : null',
    '[attr.aria-required]': 'field.required() ? "true" : null',
    '[class.is-invalid]': 'field.error() !== null',
  },
})
export class FieldControlDirective {
  protected readonly field = inject(FormFieldComponent);
}
