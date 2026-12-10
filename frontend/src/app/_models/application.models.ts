import { UploadedDocument } from './document.models';

export type ApplicationStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
export type CompanyCategory = 'Mainland' | 'FreeZone' | 'ForeignBranch';
export type StakeholderType = 'Individual' | 'Entity';

export const APPLICATION_STATUSES: readonly ApplicationStatus[] = ['Draft', 'Submitted', 'Approved', 'Rejected'];

export interface ApplicationSummary {
  id: string;
  reference: string;
  companyName: string;
  createdAt: string;
  status: ApplicationStatus;
  lastCompletedStep: number;
}

export interface ApplicationListQuery {
  status?: ApplicationStatus | null;
  search?: string | null;
}

export interface Lead {
  companyName: string;
  representativeName: string;
  email: string;
  mobile: string;
}

export interface TradeLicence {
  licenceNumber: string | null;
  legalType: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  isLocked: boolean;
  file: UploadedDocument | null;
}

export interface CompanyDetails {
  companyType: CompanyCategory | null;
  sector: string | null;
  industry: string | null;
  staffRange: string | null;
  emirate: string | null;
  branch: string | null;
  currencies: string[];
}

export interface UsAddress {
  addressLine: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Stakeholder {
  id: string;
  type: StakeholderType;
  role: string;
  ownershipPercentage: number;
  fullName: string | null;
  nationality: string | null;
  dateOfBirth: string | null;
  passportNumber: string | null;
  entityName: string | null;
  countryOfIncorporation: string | null;
  registrationNumber: string | null;
  usTaxId: string | null;
  usAddress: UsAddress | null;
}

export interface Consents {
  kfsAndTermsAccepted: boolean;
  declarationAccepted: boolean;
  promotionalConsent: boolean;
}

export interface Application {
  id: string;
  reference: string;
  status: ApplicationStatus | null;
  lastCompletedStep: number;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  lead: Lead;
  tradeLicence: TradeLicence;
  company: CompanyDetails;
  stakeholders: Stakeholder[];
  documents: UploadedDocument[];
  consents: Consents;
}

export interface CreateApplicationRequest extends Lead {
  mobileVerificationToken: string;
  emailVerificationToken: string;
}

export interface UpdateLeadRequest extends Lead {
  mobileVerificationToken: string | null;
  emailVerificationToken: string | null;
}

export interface SaveTradeLicenceRequest {
  licenceNumber: string;
  legalType: string;
  issueDate: string;
  expiryDate: string;
}

export interface SaveCompanyDetailsRequest {
  companyType: CompanyCategory;
  sector: string;
  industry: string;
  staffRange: string;
  emirate: string;
  branch: string;
  currencies: string[];
}

export interface StakeholderRequest extends Omit<Stakeholder, 'id'> {
  id: string | null;
}

export interface SaveStakeholdersRequest {
  stakeholders: StakeholderRequest[];
}

export type SubmitApplicationRequest = Consents;

export interface SubmissionResponse {
  applicationId: string;
  reference: string;
  status: ApplicationStatus;
  submittedAt: string;
}
