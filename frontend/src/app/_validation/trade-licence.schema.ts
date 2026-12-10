import { z } from 'zod';
import { ISO_DATE } from '../_utils/dates';
import { V } from './messages';
import { Patterns } from './patterns';

const EARLIEST = '1950-01-01';

export function createTradeLicenceSchema(today: () => string) {
  return z
    .object({
      fileId: z.string().min(1, V.licenceFile),
      licenceNumber: z.string().trim().regex(Patterns.licenceNumber, V.licenceNumber),
      legalType: z.string().min(1, V.legalType),
      issueDate: z
        .string()
        .regex(ISO_DATE, V.issueDate)
        .refine((date) => date >= EARLIEST && date <= today(), V.issueDate),
      expiryDate: z
        .string()
        .regex(ISO_DATE, V.expiryDate)
        .refine((date) => date >= today(), V.licenceExpired),
    })
    .superRefine(
      (licence, ctx) => {
        if (ISO_DATE.test(licence.issueDate) && ISO_DATE.test(licence.expiryDate) && licence.expiryDate <= licence.issueDate) {
          ctx.addIssue({ code: 'custom', message: V.expiryDate, path: ['expiryDate'], input: licence.expiryDate });
        }
      },
      { when: () => true },
    );
}

export type TradeLicenceValue = z.input<ReturnType<typeof createTradeLicenceSchema>>;
