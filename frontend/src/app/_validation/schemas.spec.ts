import { companySchema } from './company.schema';
import { consentsSchema } from './consents.schema';
import { leadSchema } from './lead.schema';
import { V } from './messages';
import { createStakeholderSchema, StakeholderFormValue, stakeholderListSchema, totalOwnership } from './stakeholder.schema';
import { createTradeLicenceSchema } from './trade-licence.schema';

const messages = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]));

describe('lead schema', () => {
  const valid = { companyName: 'Al Noor Trading L.L.C.', representativeName: 'Sara Ahmed', email: 'sara@alnoor.ae', mobile: '501234567' };

  it('accepts a valid lead', () => {
    expect(leadSchema.safeParse(valid).success).toBe(true);
  });

  it.each(['', 'A', '!!!', '12345'])('refuses the company name %j', (companyName) => {
    expect(messages(leadSchema.safeParse({ ...valid, companyName }))).toEqual({ companyName: V.companyName });
  });

  it.each(['Sara', 'Sara Ahmed3', 'Sara-Ahmed', 'Sara  Ahmed'])('wants alphabets only, first and last name: %j', (representativeName) => {
    expect(messages(leadSchema.safeParse({ ...valid, representativeName }))).toEqual({ representativeName: V.representativeName });
  });

  it('accepts names in Arabic letters too', () => {
    expect(leadSchema.safeParse({ ...valid, representativeName: 'سارة أحمد' }).success).toBe(true);
  });

  it('refuses personal mailboxes', () => {
    expect(messages(leadSchema.safeParse({ ...valid, email: 'sara@gmail.com' }))).toEqual({ email: V.personalEmail });
    expect(messages(leadSchema.safeParse({ ...valid, email: 'sara.alnoor.ae' }))).toEqual({ email: V.businessEmail });
  });

  it.each(['401234567', '50123456', '5012345678', '50123456a'])('wants 9 digits starting with 5: %j', (mobile) => {
    expect(messages(leadSchema.safeParse({ ...valid, mobile }))).toEqual({ mobile: V.mobile });
  });
});

describe('trade licence schema', () => {
  const schema = createTradeLicenceSchema(() => '2026-12-08');
  const valid = { fileId: 'f1', licenceNumber: 'CN-1234567', legalType: 'llc', issueDate: '2025-01-10', expiryDate: '2027-01-10' };

  it('accepts a valid licence', () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it('needs the uploaded file', () => {
    expect(messages(schema.safeParse({ ...valid, fileId: '' }))).toEqual({ fileId: V.licenceFile });
  });

  it('blocks an expired licence', () => {
    expect(messages(schema.safeParse({ ...valid, expiryDate: '2026-12-07' }))).toEqual({ expiryDate: V.licenceExpired });
  });

  it('accepts a licence expiring today', () => {
    expect(schema.safeParse({ ...valid, expiryDate: '2026-12-08' }).success).toBe(true);
  });

  it('wants the expiry after the issue date, even while another field is wrong', () => {
    const result = messages(schema.safeParse({ ...valid, legalType: '', issueDate: '2026-06-01', expiryDate: '2026-12-31' }));
    expect(result['legalType']).toBe(V.legalType);
    expect(schema.safeParse({ ...valid, issueDate: '2027-02-01' }).success).toBe(false);
  });

  it('refuses an issue date in the future', () => {
    expect(messages(schema.safeParse({ ...valid, issueDate: '2026-12-09' }))).toEqual({ issueDate: V.issueDate });
  });
});

describe('company schema', () => {
  it('names every missing choice', () => {
    const result = messages(
      companySchema.safeParse({ companyType: '', sector: '', industry: '', staffRange: '', emirate: '', branch: '', currencies: [] }),
    );
    expect(result).toEqual({
      companyType: V.companyType,
      sector: V.sector,
      industry: V.industry,
      staffRange: V.staffRange,
      emirate: V.emirate,
      branch: V.branch,
      currencies: V.currencies,
    });
  });
});

describe('stakeholder schema', () => {
  const schema = createStakeholderSchema(() => '2026-12-08', () => '2008-12-08');
  const blankAddress = { addressLine: '', city: '', state: '', zipCode: '' };
  const person: StakeholderFormValue = {
    type: 'Individual',
    role: 'shareholder',
    ownershipPercentage: 60,
    fullName: 'Sara Ahmed',
    nationality: 'AE',
    dateOfBirth: '1985-01-01',
    passportNumber: 'P1234567',
    entityName: '',
    countryOfIncorporation: '',
    registrationNumber: '',
    usTaxId: '',
    usAddress: blankAddress,
  };

  it('accepts an individual with no US details when not American', () => {
    expect(schema.safeParse(person).success).toBe(true);
  });

  it('asks a US national for the TIN/SSN and a US address', () => {
    expect(messages(schema.safeParse({ ...person, nationality: 'US' }))).toEqual({
      usTaxId: V.usTaxId,
      'usAddress.addressLine': V.usAddressLine,
      'usAddress.city': V.usCity,
      'usAddress.state': V.usState,
      'usAddress.zipCode': V.usZipCode,
    });
  });

  it('wants exactly 9 digits in the TIN/SSN', () => {
    const us = { ...person, nationality: 'US', usAddress: { addressLine: '10 Main Street', city: 'Austin', state: 'TX', zipCode: '73301' } };
    expect(messages(schema.safeParse({ ...us, usTaxId: '12345678' }))).toEqual({ usTaxId: V.usTaxId });
    expect(schema.safeParse({ ...us, usTaxId: '123456789' }).success).toBe(true);
  });

  it('applies the US rule to an entity incorporated in the US', () => {
    const entity: StakeholderFormValue = {
      ...person,
      type: 'Entity',
      fullName: '',
      nationality: '',
      dateOfBirth: '',
      passportNumber: '',
      entityName: 'Acme Holdings Inc',
      countryOfIncorporation: 'US',
      registrationNumber: '01234567',
    };
    expect(Object.keys(messages(schema.safeParse(entity)))).toContain('usTaxId');
  });

  it('checks the fields of the chosen type only', () => {
    expect(messages(schema.safeParse({ ...person, type: 'Entity' }))).toEqual({
      entityName: V.entityName,
      countryOfIncorporation: V.countryOfIncorporation,
      registrationNumber: V.registrationNumber,
    });
  });

  it('wants an adult', () => {
    expect(messages(schema.safeParse({ ...person, dateOfBirth: '2010-05-05' }))).toEqual({ dateOfBirth: V.minimumAge });
  });

  it.each([null, -1, 100.01, 10.555])('refuses the ownership %j', (ownershipPercentage) => {
    expect(messages(schema.safeParse({ ...person, ownershipPercentage }))).toEqual({ ownershipPercentage: V.ownership });
  });
});

describe('stakeholder list', () => {
  const share = (ownershipPercentage: number) => ({ ownershipPercentage });

  it('needs at least one and at most ten', () => {
    expect(messages(stakeholderListSchema.safeParse([]))).toEqual({ '': V.stakeholdersRequired });
    expect(messages(stakeholderListSchema.safeParse(Array.from({ length: 11 }, () => share(1))))).toEqual({ '': V.stakeholdersMaximum });
  });

  it('blocks a total above 100%', () => {
    expect(messages(stakeholderListSchema.safeParse([share(60.5), share(39.51)]))).toEqual({ '': V.ownershipTotal });
  });

  it('adds up decimals exactly', () => {
    expect(totalOwnership([share(33.33), share(33.33), share(33.34)])).toBe(100);
    expect(stakeholderListSchema.safeParse([share(33.33), share(33.33), share(33.34)]).success).toBe(true);
  });
});

describe('consents schema', () => {
  it('needs KFS and T&C and the declaration, not the promotional consent', () => {
    expect(messages(consentsSchema.safeParse({ kfsAndTermsAccepted: false, declarationAccepted: false, promotionalConsent: false }))).toEqual({
      kfsAndTermsAccepted: V.kfsAndTerms,
      declarationAccepted: V.declaration,
    });
    expect(consentsSchema.safeParse({ kfsAndTermsAccepted: true, declarationAccepted: true, promotionalConsent: false }).success).toBe(true);
  });
});
