import { CompanyCategory } from './application.models';

export interface LookupOption {
  code: string;
  nameEn: string;
  nameAr: string;
  parentCode: string | null;
}

export interface DocumentRequirement {
  category: CompanyCategory;
  code: string;
  nameEn: string;
  nameAr: string;
  acceptedExtensions: string[];
  maxSizeMb: number;
}

export interface ReferenceData {
  companyTypes: LookupOption[];
  legalTypes: LookupOption[];
  sectors: LookupOption[];
  industries: LookupOption[];
  staffRanges: LookupOption[];
  emirates: LookupOption[];
  branches: LookupOption[];
  currencies: LookupOption[];
  countries: LookupOption[];
  usStates: LookupOption[];
  stakeholderRoles: LookupOption[];
  documentRequirements: DocumentRequirement[];
  tradeLicenceMaxSizeMb: number;
}
