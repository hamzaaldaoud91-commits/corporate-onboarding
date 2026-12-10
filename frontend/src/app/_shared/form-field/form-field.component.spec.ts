import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import en from '../../../../public/i18n/en.json';
import { createLeadForm } from '../../pages/onboarding/onboarding.forms';
import { FieldControlDirective, FormFieldComponent } from './form-field.component';

@Component({
  imports: [ReactiveFormsModule, FormFieldComponent, FieldControlDirective],
  template: `
    <form [formGroup]="form">
      <app-form-field label="fields.companyName" hint="hints.representativeName" [control]="form.controls.companyName" required>
        <input appFieldControl formControlName="companyName" />
      </app-form-field>
    </form>
  `,
})
class HostComponent {
  readonly form = createLeadForm();
}

describe('FormFieldComponent', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideTranslateService({ lang: 'en' })] });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    translate.use('en');

    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, input: element.querySelector('input') as HTMLInputElement };
  }

  it('labels the input and links its hint', async () => {
    const { element, input } = await render();
    const label = element.querySelector('label') as HTMLLabelElement;

    expect(label.htmlFor).toBe(input.id);
    expect(label.textContent).toContain('Company name');
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(`${input.id}-hint`);
  });

  it('shows the exact message once the field is left, and marks the input invalid', async () => {
    const { fixture, element, input } = await render();

    input.value = '@@';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(element.querySelector('.invalid-feedback')?.textContent?.trim()).toBe('');

    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(element.querySelector('.invalid-feedback')?.textContent?.trim()).toBe('Please enter a valid Company Name');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(`${input.id}-error`);
  });

  it('clears the message when the value becomes valid', async () => {
    const { fixture, element, input } = await render();
    fixture.componentInstance.form.controls.companyName.markAsTouched();
    await fixture.whenStable();
    expect(element.querySelector('.invalid-feedback')?.textContent).toContain('Please enter a valid Company Name');

    input.value = 'Al Noor Trading LLC';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(element.querySelector('.invalid-feedback')?.textContent?.trim()).toBe('');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });
});
