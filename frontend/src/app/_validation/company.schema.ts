import { z } from 'zod';
import { V } from './messages';

export const companySchema = z.object({
  companyType: z.enum(['Mainland', 'FreeZone', 'ForeignBranch'], V.companyType),
  sector: z.string().min(1, V.sector),
  industry: z.string().min(1, V.industry),
  staffRange: z.string().min(1, V.staffRange),
  emirate: z.string().min(1, V.emirate),
  branch: z.string().min(1, V.branch),
  currencies: z.array(z.string()).min(1, V.currencies),
});

export type CompanyValue = z.input<typeof companySchema>;
