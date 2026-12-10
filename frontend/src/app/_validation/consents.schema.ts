import { z } from 'zod';
import { V } from './messages';

export const consentsSchema = z.object({
  kfsAndTermsAccepted: z.literal(true, V.kfsAndTerms),
  declarationAccepted: z.literal(true, V.declaration),
  promotionalConsent: z.boolean(),
});

export type ConsentsValue = z.input<typeof consentsSchema>;
