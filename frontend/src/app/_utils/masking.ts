import { AuditDetails } from '../_models/audit.models';

export function maskMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  return digits.length < 9 ? '+971 •••' : `+971 ${digits.slice(0, 2)} ••• ${digits.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  return at <= 0 ? '•••' : `${email[0]}•••${email.slice(at)}`;
}

const SECRET_WORDS = ['code', 'otp', 'token', 'password', 'pin', 'secret'];

export function sanitizeAuditDetails(details: AuditDetails): AuditDetails {
  const clean: AuditDetails = {};
  for (const [key, value] of Object.entries(details)) {
    const lower = key.toLowerCase();
    if (SECRET_WORDS.some((word) => lower.includes(word))) continue;
    clean[key] = typeof value === 'string' && value.length > 200 ? value.slice(0, 200) : value;
  }
  return clean;
}
