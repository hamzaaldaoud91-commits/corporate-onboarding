import { HttpErrorResponse, HttpEvent, HttpEventType, HttpResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { injectFileUpload } from './inject-file-upload';

const pdf = (name = 'licence.pdf', size = 0) =>
  new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]), new Uint8Array(size)], name, { type: 'application/pdf' });

describe('injectFileUpload', () => {
  let uploads: Subject<HttpEvent<{ id: string }>>[];
  let http: HttpTestingController;

  const create = () =>
    TestBed.runInInjectionContext(() =>
      injectFileUpload<{ id: string }>({
        accept: () => ['.pdf'],
        maxSizeMb: () => 1,
        upload: () => {
          const upload = new Subject<HttpEvent<{ id: string }>>();
          uploads.push(upload);
          return upload;
        },
        audit: { documentType: () => 'moa', applicationId: () => 'app-1' },
      }),
    );

  beforeEach(() => {
    uploads = [];
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.match('/api/audit');
  });

  it('refuses a type that is not accepted, before uploading', async () => {
    const upload = create();
    await upload.select(new File(['hello'], 'notes.txt'));

    expect(upload.status()).toBe('invalid');
    expect(upload.error()?.key).toBe('files.invalidType');
    expect(uploads.length).toBe(0);
  });

  it('refuses a file over the size limit', async () => {
    const upload = create();
    await upload.select(pdf('big.pdf', 1024 * 1024));

    expect(upload.error()).toEqual({ key: 'files.tooLarge', params: { max: 1 } });
  });

  it('refuses a renamed file whose content is not a PDF', async () => {
    const upload = create();
    await upload.select(new File(['MZ fake executable'], 'licence.pdf'));

    expect(upload.error()?.key).toBe('files.contentMismatch');
  });

  it('reports progress, then the result', async () => {
    const upload = create();
    await upload.select(pdf());
    expect(upload.status()).toBe('uploading');

    uploads[0].next({ type: HttpEventType.UploadProgress, loaded: 50, total: 200 });
    expect(upload.progress()).toBe(25);

    uploads[0].next(new HttpResponse({ body: { id: 'doc-1' } }));
    expect(upload.status()).toBe('uploaded');
    expect(upload.result()).toEqual({ id: 'doc-1' });
  });

  it('can retry a failed upload with the same file', async () => {
    const upload = create();
    await upload.select(pdf());
    uploads[0].error(new HttpErrorResponse({ status: 503, error: { code: 'Document.UploadFailed' } }));

    expect(upload.status()).toBe('failed');
    expect(upload.error()?.key).toBe('apiErrors.Document.UploadFailed');

    upload.retry();
    expect(uploads.length).toBe(2);
    expect(upload.status()).toBe('uploading');
  });
});
