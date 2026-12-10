import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Application,
  ApplicationListQuery,
  ApplicationSummary,
  CreateApplicationRequest,
  SaveCompanyDetailsRequest,
  SaveStakeholdersRequest,
  SaveTradeLicenceRequest,
  SubmissionResponse,
  SubmitApplicationRequest,
  UpdateLeadRequest,
} from '../_models/application.models';
import { SILENT_ERRORS } from '../core/http/api-problem';

@Injectable({ providedIn: 'root' })
export class ApplicationsService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/applications';
  private readonly quiet = { context: new HttpContext().set(SILENT_ERRORS, true) };

  list(query: ApplicationListQuery = {}): Observable<ApplicationSummary[]> {
    let params = new HttpParams();
    if (query.status) params = params.set('status', query.status);
    if (query.search?.trim()) params = params.set('search', query.search.trim());
    return this.http.get<ApplicationSummary[]>(this.base, { params });
  }

  get(id: string): Observable<Application> {
    return this.http.get<Application>(`${this.base}/${id}`, this.quiet);
  }

  create(request: CreateApplicationRequest): Observable<Application> {
    return this.http.post<Application>(this.base, request, this.quiet);
  }

  updateLead(id: string, request: UpdateLeadRequest): Observable<Application> {
    return this.http.put<Application>(`${this.base}/${id}/lead`, request, this.quiet);
  }

  saveTradeLicence(id: string, request: SaveTradeLicenceRequest): Observable<Application> {
    return this.http.put<Application>(`${this.base}/${id}/trade-licence`, request, this.quiet);
  }

  saveCompany(id: string, request: SaveCompanyDetailsRequest): Observable<Application> {
    return this.http.put<Application>(`${this.base}/${id}/company`, request, this.quiet);
  }

  saveStakeholders(id: string, request: SaveStakeholdersRequest): Observable<Application> {
    return this.http.put<Application>(`${this.base}/${id}/stakeholders`, request, this.quiet);
  }

  completeDocuments(id: string): Observable<Application> {
    return this.http.post<Application>(`${this.base}/${id}/documents/complete`, {}, this.quiet);
  }

  submit(id: string, request: SubmitApplicationRequest, idempotencyKey: string): Observable<SubmissionResponse> {
    return this.http.post<SubmissionResponse>(`${this.base}/${id}/submit`, request, {
      ...this.quiet,
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  }
}
