import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { ReferenceDataService } from '../../../../_services/reference-data.service';
import { FieldControlDirective, FormFieldComponent } from '../../../../_shared/form-field/form-field.component';
import { isUsPerson } from '../../../../_validation/stakeholder.schema';
import { LanguageService } from '../../../../core/i18n/language.service';
import { newId } from '../../../../_utils/new-id';
import { todayIso } from '../../../../_utils/dates';
import { createStakeholderForm } from '../../onboarding.forms';
import { StakeholderDraft } from '../../onboarding.store';

export interface StakeholderDialogData {
  stakeholder: StakeholderDraft | null;
}

@Component({
  selector: 'app-stakeholder-dialog',
  imports: [ReactiveFormsModule, TranslatePipe, FormFieldComponent, FieldControlDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stakeholder-dialog.component.html',
})
export class StakeholderDialogComponent {
  private readonly data = inject<StakeholderDialogData>(DIALOG_DATA);
  private readonly dialogRef = inject<DialogRef<StakeholderDraft>>(DialogRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly refData = inject(ReferenceDataService);
  protected readonly language = inject(LanguageService);

  protected readonly editing = this.data.stakeholder !== null;
  protected readonly form = createStakeholderForm();
  protected readonly today = todayIso();

  private readonly value = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });
  protected readonly type = computed(() => this.value().type);
  protected readonly usPerson = computed(() => isUsPerson(this.value()));

  constructor() {
    const stakeholder = this.data.stakeholder;
    if (stakeholder) {
      this.form.reset({
        type: stakeholder.type,
        role: stakeholder.role,
        ownershipPercentage: stakeholder.ownershipPercentage,
        fullName: stakeholder.fullName ?? '',
        nationality: stakeholder.nationality ?? '',
        dateOfBirth: stakeholder.dateOfBirth ?? '',
        passportNumber: stakeholder.passportNumber ?? '',
        entityName: stakeholder.entityName ?? '',
        countryOfIncorporation: stakeholder.countryOfIncorporation ?? '',
        registrationNumber: stakeholder.registrationNumber ?? '',
        usTaxId: stakeholder.usTaxId ?? '',
        usAddress: stakeholder.usAddress ?? { addressLine: '', city: '', state: '', zipCode: '' },
      });
    }
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), {
        injector: this.injector,
      });
      return;
    }

    const value = this.form.getRawValue();
    const individual = value.type === 'Individual';
    const us = isUsPerson(value);
    const text = (input: string) => input.trim() || null;

    this.dialogRef.close({
      localId: this.data.stakeholder?.localId ?? newId(),
      id: this.data.stakeholder?.id ?? null,
      type: individual ? 'Individual' : 'Entity',
      role: value.role,
      ownershipPercentage: value.ownershipPercentage ?? 0,
      fullName: individual ? text(value.fullName) : null,
      nationality: individual ? value.nationality : null,
      dateOfBirth: individual ? value.dateOfBirth : null,
      passportNumber: individual ? text(value.passportNumber.toUpperCase()) : null,
      entityName: individual ? null : text(value.entityName),
      countryOfIncorporation: individual ? null : value.countryOfIncorporation,
      registrationNumber: individual ? null : text(value.registrationNumber.toUpperCase()),
      usTaxId: us ? text(value.usTaxId) : null,
      usAddress: us
        ? {
            addressLine: value.usAddress.addressLine.trim(),
            city: value.usAddress.city.trim(),
            state: value.usAddress.state,
            zipCode: value.usAddress.zipCode.trim(),
          }
        : null,
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected onlyDigits(control: 'usTaxId'): void {
    const field = this.form.controls[control];
    const digits = field.value.replace(/\D/g, '').slice(0, 9);
    if (digits !== field.value) field.setValue(digits);
  }
}
