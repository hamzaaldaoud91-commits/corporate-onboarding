import { AbstractControl, FormArray, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ZodType } from 'zod';

export type ZodErrorMap = Readonly<Record<string, string>>;

export function zodValidator(schema: ZodType): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control instanceof FormGroup || control instanceof FormArray ? control.getRawValue() : control.value;
    const result = schema.safeParse(value);
    if (result.success) return null;

    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.map(String).join('.');
      errors[path] ??= issue.message;
    }
    return { zod: errors };
  };
}

export function zodErrorFor(control: AbstractControl): string | null {
  const server: unknown = control.errors?.['server'];
  if (typeof server === 'string') return server;

  const path: string[] = [];
  let current: AbstractControl = control;
  while (current.parent) {
    const parent: AbstractControl = current.parent;
    const key = keyOf(parent, current);
    if (key === null) return null;
    path.unshift(key);

    const map = parent.errors?.['zod'] as ZodErrorMap | undefined;
    const message = map?.[path.join('.')];
    if (message) return message;
    current = parent;
  }
  return null;
}

export function setServerErrors(group: FormGroup, fieldErrors: Record<string, string[]>): void {
  for (const [field, messages] of Object.entries(fieldErrors)) {
    const control = group.get(field);
    if (control && messages[0]) {
      control.setErrors({ server: messages[0] });
      control.markAsTouched();
    }
  }
}

function keyOf(parent: AbstractControl, child: AbstractControl): string | null {
  if (parent instanceof FormGroup) {
    for (const [key, control] of Object.entries(parent.controls)) {
      if (control === child) return key;
    }
  }
  if (parent instanceof FormArray) {
    const index = parent.controls.indexOf(child);
    return index >= 0 ? String(index) : null;
  }
  return null;
}
