export type AuditAction =
  | 'otp.sent'
  | 'otp.verify.succeeded'
  | 'otp.verify.failed'
  | 'otp.expired'
  | 'file.rejected'
  | 'file.uploaded'
  | 'file.upload.failed'
  | 'file.removed'
  | 'application.created'
  | 'step.saved'
  | 'stakeholder.added'
  | 'stakeholder.updated'
  | 'stakeholder.removed'
  | 'licence.duplicate.found'
  | 'application.submitted'
  | 'application.submit.failed';

export type AuditDetails = Record<string, string | number | boolean | null>;

export interface AuditEventRequest {
  action: AuditAction;
  applicationId: string | null;
  details: AuditDetails;
}
