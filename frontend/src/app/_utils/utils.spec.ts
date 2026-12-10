import { describeKinds, detectFileKind, formatFileSize } from './file-check';
import { maskEmail, maskMobile, sanitizeAuditDetails } from './masking';

describe('file checks', () => {
  it('reads the real type from the first bytes', async () => {
    expect(await detectFileKind(new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])]))).toBe('pdf');
    expect(await detectFileKind(new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])]))).toBe('png');
    expect(await detectFileKind(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])]))).toBe('jpg');
    expect(await detectFileKind(new Blob(['PK zip']))).toBeNull();
  });

  it('describes the accepted types like the API does', () => {
    expect(describeKinds(['.pdf'])).toBe('PDF');
    expect(describeKinds(['.pdf', '.jpg', '.jpeg', '.png'])).toBe('PDF, JPG or PNG');
    expect(describeKinds(['.jpg', '.png'], 'ar')).toBe('JPG أو PNG');
  });

  it('formats sizes', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(5.5 * 1024 * 1024)).toBe('5.5 MB');
  });
});

describe('masking', () => {
  it('hides most of a mobile number and an email', () => {
    expect(maskMobile('501234567')).toBe('+971 50 ••• 4567');
    expect(maskEmail('omar@alnoor.ae')).toBe('o•••@alnoor.ae');
  });

  it('drops audit details that could hold a secret', () => {
    expect(sanitizeAuditDetails({ channel: 'Mobile', code: '123456', verificationToken: 'abc', otp: '1', attemptsRemaining: 2 })).toEqual({
      channel: 'Mobile',
      attemptsRemaining: 2,
    });
  });
});
