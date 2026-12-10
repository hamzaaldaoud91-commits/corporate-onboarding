export const Patterns = {
  companyName: /^(?=.*\p{L})[\p{L}\p{N} &.,'()\-/]{2,100}$/u,
  personName: /^(?=.{3,100}$)\p{L}+(?: \p{L}+)+$/u,
  email: /^(?=.{6,254}$)[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/,
  uaeMobile: /^5\d{8}$/,
  otpCode: /^\d{6}$/,
  licenceNumber: /^(?=.*\d)[A-Za-z0-9][A-Za-z0-9\-/]{3,19}$/,
  entityName: /^(?=.*\p{L})[\p{L}\p{N} &.,'()\-/]{2,150}$/u,
  passportNumber: /^[A-Za-z0-9]{6,12}$/,
  registrationNumber: /^[A-Za-z0-9][A-Za-z0-9\-/]{2,29}$/,
  usTaxId: /^\d{9}$/,
  addressLine: /^(?=.*\p{L})[\p{L}\p{N} #.,'\-/]{5,100}$/u,
  city: /^(?=.{2,50}$)\p{L}+(?:[ '-]\p{L}+)*$/u,
  zipCode: /^\d{5}(?:-\d{4})?$/,
} as const;

export const PERSONAL_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'rocketmail.com',
  'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'live.com', 'msn.com', 'icloud.com', 'me.com',
  'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.net', 'mail.com',
  'yandex.com', 'yandex.ru', 'zoho.com', 'inbox.com',
]);

export function isBusinessEmail(email: string): boolean {
  const value = email.trim();
  if (!Patterns.email.test(value)) return true;
  return !PERSONAL_EMAIL_DOMAINS.has(value.slice(value.lastIndexOf('@') + 1).toLowerCase());
}

export const STAKEHOLDERS_MAXIMUM = 10;
export const MINIMUM_STAKEHOLDER_AGE = 18;
export const UNITED_STATES = 'US';
