import { FormControl, FormGroup } from '@angular/forms';
import { CompanyCategory } from '../../_models/application.models';
import { companySchema } from '../../_validation/company.schema';
import { consentsSchema } from '../../_validation/consents.schema';
import { leadSchema } from '../../_validation/lead.schema';
import { createTradeLicenceSchema } from '../../_validation/trade-licence.schema';
import { createStakeholderSchema } from '../../_validation/stakeholder.schema';
import { zodValidator } from '../../_validation/zod-form';
import { todayIso, yearsAgoIso } from '../../_utils/dates';
import { MINIMUM_STAKEHOLDER_AGE } from '../../_validation/patterns';

export function createLeadForm() {
  return new FormGroup(
    {
      companyName: new FormControl('', { nonNullable: true }),
      representativeName: new FormControl('', { nonNullable: true }),
      email: new FormControl('', { nonNullable: true }),
      mobile: new FormControl('', { nonNullable: true }),
    },
    { validators: zodValidator(leadSchema) },
  );
}

export function createTradeLicenceForm() {
  return new FormGroup(
    {
      fileId: new FormControl('', { nonNullable: true }),
      licenceNumber: new FormControl('', { nonNullable: true }),
      legalType: new FormControl('', { nonNullable: true }),
      issueDate: new FormControl('', { nonNullable: true }),
      expiryDate: new FormControl('', { nonNullable: true }),
    },
    { validators: zodValidator(createTradeLicenceSchema(todayIso)) },
  );
}

export function createCompanyForm() {
  return new FormGroup(
    {
      companyType: new FormControl<CompanyCategory | ''>('', { nonNullable: true }),
      sector: new FormControl('', { nonNullable: true }),
      industry: new FormControl('', { nonNullable: true }),
      staffRange: new FormControl('', { nonNullable: true }),
      emirate: new FormControl('', { nonNullable: true }),
      branch: new FormControl('', { nonNullable: true }),
      currencies: new FormControl<string[]>([], { nonNullable: true }),
    },
    { validators: zodValidator(companySchema) },
  );
}

export function createStakeholderForm() {
  return new FormGroup(
    {
      type: new FormControl<'' | 'Individual' | 'Entity'>('', { nonNullable: true }),
      role: new FormControl('', { nonNullable: true }),
      ownershipPercentage: new FormControl<number | null>(null),
      fullName: new FormControl('', { nonNullable: true }),
      nationality: new FormControl('', { nonNullable: true }),
      dateOfBirth: new FormControl('', { nonNullable: true }),
      passportNumber: new FormControl('', { nonNullable: true }),
      entityName: new FormControl('', { nonNullable: true }),
      countryOfIncorporation: new FormControl('', { nonNullable: true }),
      registrationNumber: new FormControl('', { nonNullable: true }),
      usTaxId: new FormControl('', { nonNullable: true }),
      usAddress: new FormGroup({
        addressLine: new FormControl('', { nonNullable: true }),
        city: new FormControl('', { nonNullable: true }),
        state: new FormControl('', { nonNullable: true }),
        zipCode: new FormControl('', { nonNullable: true }),
      }),
    },
    { validators: zodValidator(createStakeholderSchema(todayIso, () => yearsAgoIso(MINIMUM_STAKEHOLDER_AGE))) },
  );
}

export function createConsentsForm() {
  return new FormGroup(
    {
      kfsAndTermsAccepted: new FormControl(false, { nonNullable: true }),
      declarationAccepted: new FormControl(false, { nonNullable: true }),
      promotionalConsent: new FormControl(false, { nonNullable: true }),
    },
    { validators: zodValidator(consentsSchema) },
  );
}

export type LeadForm = ReturnType<typeof createLeadForm>;
export type TradeLicenceForm = ReturnType<typeof createTradeLicenceForm>;
export type CompanyForm = ReturnType<typeof createCompanyForm>;
export type StakeholderForm = ReturnType<typeof createStakeholderForm>;
export type ConsentsForm = ReturnType<typeof createConsentsForm>;
