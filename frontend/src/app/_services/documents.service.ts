import { HttpClient, HttpContext, HttpEvent } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { TradeLicenceUpload, UploadedDocument } from '../_models/document.models';
import { SILENT_ERRORS } from '../core/http/api-problem';

@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private readonly http = inject(HttpClient);
  private readonly context = new HttpContext().set(SILENT_ERRORS, true);

  uploadTradeLicence(applicationId: string, file: File): Observable<HttpEvent<TradeLicenceUpload>> {
    return this.http.post<TradeLicenceUpload>(`/api/applications/${applicationId}/trade-licence/file`, this.form(file), {
      context: this.context,
      reportProgress: true,
      observe: 'events',
    });
  }

  upload(applicationId: string, documentType: string, file: File): Observable<HttpEvent<UploadedDocument>> {
    return this.http.put<UploadedDocument>(`/api/applications/${applicationId}/documents/${documentType}`, this.form(file), {
      context: this.context,
      reportProgress: true,
      observe: 'events',
    });
  }

  remove(applicationId: string, documentType: string): Observable<void> {
    return this.http.delete<void>(`/api/applications/${applicationId}/documents/${documentType}`, { context: this.context });
  }

  private form(file: File): FormData {
    const body = new FormData();
    body.append('file', file, file.name);
    return body;
  }
}
