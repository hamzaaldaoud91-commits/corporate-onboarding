import { z } from 'zod';
import { V } from './messages';
import { Patterns, isBusinessEmail } from './patterns';

export const leadSchema = z.object({
  companyName: z.string().trim().regex(Patterns.companyName, V.companyName),
  representativeName: z.string().trim().regex(Patterns.personName, V.representativeName),
  email: z.string().trim().regex(Patterns.email, V.businessEmail).refine(isBusinessEmail, V.personalEmail),
  mobile: z.string().trim().regex(Patterns.uaeMobile, V.mobile),
});

export type LeadValue = z.input<typeof leadSchema>;

export const otpCodeSchema = z.string().trim().regex(Patterns.otpCode, V.otpCode);
