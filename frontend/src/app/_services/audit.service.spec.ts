import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
  });

  it('sends every action through one call, without secrets', () => {
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(AuditService).log('otp.verify.failed', { channel: 'Mobile', code: '000000', attemptsRemaining: 2 }, 'app-1');

    const request = http.expectOne('/api/audit');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      action: 'otp.verify.failed',
      applicationId: 'app-1',
      details: { channel: 'Mobile', attemptsRemaining: 2 },
    });
    request.flush(null, { status: 202, statusText: 'Accepted' });
    http.verify();
  });

  it('never throws when the audit call fails', () => {
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuditService).log('file.uploaded', { fileName: 'moa.pdf' });
    expect(() => http.expectOne('/api/audit').flush(null, { status: 500, statusText: 'Error' })).not.toThrow();
  });
});
