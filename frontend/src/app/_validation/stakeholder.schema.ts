import { z } from 'zod';
import { ISO_DATE } from '../_utils/dates';
import { V } from './messages';
import { Patterns, STAKEHOLDERS_MAXIMUM, UNITED_STATES } from './patterns';

export interface StakeholderFormValue {
  type: '' | 'Individual' | 'Entity';
  role: string;
  ownershipPercentage: number | null;
  fullName: string;
  nationality: string;
  dateOfBirth: string;
  passportNumber: string;
  entityName: string;
  countryOfIncorporation: string;
  registrationNumber: string;
  usTaxId: string;
  usAddress: { addressLine: string; city: string; state: string; zipCode: string };
}

export function isUsPerson(value: Pick<StakeholderFormValue, 'type' | 'nationality' | 'countryOfIncorporation'>): boolean {
  return value.type === 'Individual' ? value.nationality === UNITED_STATES : value.type === 'Entity' && value.countryOfIncorporation === UNITED_STATES;
}

const hasTwoDecimalsAtMost = (value: number) => Math.round(value * 100) === value * 100;

export function createStakeholderSchema(today: () => string, adultBefore: () => string) {
  return z
    .object({
      type: z.enum(['Individual', 'Entity'], V.stakeholderType),
      role: z.string().min(1, V.role),
      ownershipPercentage: z
        .number(V.ownership)
        .min(0, V.ownership)
        .max(100, V.ownership)
        .refine(hasTwoDecimalsAtMost, V.ownership),
      fullName: z.string(),
      nationality: z.string(),
      dateOfBirth: z.string(),
      passportNumber: z.string(),
      entityName: z.string(),
      countryOfIncorporation: z.string(),
      registrationNumber: z.string(),
      usTaxId: z.string(),
      usAddress: z.object({ addressLine: z.string(), city: z.string(), state: z.string(), zipCode: z.string() }),
    })
    .superRefine(
      (value, ctx) => {
        const fail = (path: (string | number)[], message: string) =>
          ctx.addIssue({ code: 'custom', message, path, input: value });

        if (value.type === 'Individual') {
          if (!Patterns.personName.test(value.fullName.trim())) fail(['fullName'], V.fullName);
          if (!value.nationality) fail(['nationality'], V.nationality);
          if (!ISO_DATE.test(value.dateOfBirth) || value.dateOfBirth > today() || value.dateOfBirth < '1900-01-01') {
            fail(['dateOfBirth'], V.dateOfBirth);
          } else if (value.dateOfBirth > adultBefore()) {
            fail(['dateOfBirth'], V.minimumAge);
          }
          if (!Patterns.passportNumber.test(value.passportNumber.trim())) fail(['passportNumber'], V.passportNumber);
        }

        if (value.type === 'Entity') {
          if (!Patterns.entityName.test(value.entityName.trim())) fail(['entityName'], V.entityName);
          if (!value.countryOfIncorporation) fail(['countryOfIncorporation'], V.countryOfIncorporation);
          if (!Patterns.registrationNumber.test(value.registrationNumber.trim())) fail(['registrationNumber'], V.registrationNumber);
        }

        if (isUsPerson(value)) {
          if (!Patterns.usTaxId.test(value.usTaxId.trim())) fail(['usTaxId'], V.usTaxId);
          if (!Patterns.addressLine.test(value.usAddress.addressLine.trim())) fail(['usAddress', 'addressLine'], V.usAddressLine);
          if (!Patterns.city.test(value.usAddress.city.trim())) fail(['usAddress', 'city'], V.usCity);
          if (!value.usAddress.state) fail(['usAddress', 'state'], V.usState);
          if (!Patterns.zipCode.test(value.usAddress.zipCode.trim())) fail(['usAddress', 'zipCode'], V.usZipCode);
        }
      },
      { when: () => true },
    );
}

export const stakeholderListSchema = z
  .array(z.object({ ownershipPercentage: z.number() }))
  .min(1, V.stakeholdersRequired)
  .max(STAKEHOLDERS_MAXIMUM, V.stakeholdersMaximum)
  .refine((list) => totalOwnership(list) <= 100, V.ownershipTotal);

export function totalOwnership(list: readonly { ownershipPercentage: number }[]): number {
  return list.reduce((sum, item) => sum + Math.round(item.ownershipPercentage * 100), 0) / 100;
}
