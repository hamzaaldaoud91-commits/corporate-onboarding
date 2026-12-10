import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, isDevMode } from '@angular/core';
import { AuditAction, AuditDetails, AuditEventRequest } from '../_models/audit.models';
import { SILENT_ERRORS } from '../core/http/api-problem';
import { sanitizeAuditDetails } from '../_utils/masking';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);

  log(action: AuditAction, details: AuditDetails = {}, applicationId: string | null = null): void {
    const entry: AuditEventRequest = { action, applicationId, details: sanitizeAuditDetails(details) };

    if (isDevMode()) {
      console.info('[audit]', action, entry.details);
    }

    this.http
      .post<void>('/api/audit', entry, { context: new HttpContext().set(SILENT_ERRORS, true) })
      .subscribe({ error: () => undefined });
  }
}
