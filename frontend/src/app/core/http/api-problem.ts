import { HttpContextToken, HttpErrorResponse } from '@angular/common/http';
import { UiMessage } from '../../_models/ui-message.models';

export interface ApiProblem {
  status: number;
  code: string | null;
  detail: string | null;
  fieldErrors: Record<string, string[]>;
  extensions: Record<string, unknown>;
}

export const SILENT_ERRORS = new HttpContextToken<boolean>(() => false);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function toApiProblem(error: unknown): ApiProblem {
  if (!(error instanceof HttpErrorResponse)) {
    return { status: -1, code: null, detail: null, fieldErrors: {}, extensions: {} };
  }

  const body = isRecord(error.error) ? error.error : {};
  const fieldErrors: Record<string, string[]> = {};
  if (isRecord(body['errors'])) {
    for (const [field, messages] of Object.entries(body['errors'])) {
      if (Array.isArray(messages)) {
        const key = field.charAt(0).toLowerCase() + field.slice(1);
        fieldErrors[key] = messages.filter((m): m is string => typeof m === 'string');
      }
    }
  }

  return {
    status: error.status,
    code: typeof body['code'] === 'string' ? body['code'] : null,
    detail: typeof body['detail'] === 'string' ? body['detail'] : null,
    fieldErrors,
    extensions: body,
  };
}

export function problemNumber(problem: ApiProblem, key: string): number | null {
  const value = problem.extensions[key];
  return typeof value === 'number' ? value : null;
}

export function problemString(problem: ApiProblem, key: string): string | null {
  const value = problem.extensions[key];
  return typeof value === 'string' ? value : null;
}

const KNOWN_CODES = new Set([
  'Otp.Incorrect', 'Otp.Expired', 'Otp.MaxAttempts', 'Otp.TooSoon', 'Otp.NotFound', 'Otp.MobileNotVerified',
  'Application.NotFound', 'Application.NotEditable', 'Application.StepNotAvailable', 'Application.MobileNotVerified',
  'Application.EmailNotVerified', 'Application.LicenceFileMissing', 'Application.LicenceLocked', 'Application.DuplicateLicence',
  'Document.Empty', 'Document.ContentMismatch', 'Document.NotInChecklist', 'Document.NotFound', 'Document.UploadFailed',
  'Document.InvalidType', 'Document.TooLarge', 'Submission.AlreadySubmitted', 'Submission.ServiceUnavailable',
  'Request.TooLarge', 'Server.Unexpected',
]);

export function problemMessage(problem: ApiProblem): UiMessage {
  if (problem.status === 0) return { key: 'apiErrors.Network' };
  if (problem.code && KNOWN_CODES.has(problem.code)) {
    const params: Record<string, string | number> = {};
    for (const key of ['attemptsRemaining', 'retryAfterSeconds', 'maxSizeMb', 'allowed']) {
      const value = problem.extensions[key];
      if (typeof value === 'string' || typeof value === 'number') params[key] = value;
    }
    return { key: `apiErrors.${problem.code}`, params };
  }
  const firstFieldError = Object.values(problem.fieldErrors)[0]?.[0];
  if (firstFieldError) return { key: 'apiErrors.Validation' };
  return { key: 'apiErrors.Server.Unexpected' };
}
