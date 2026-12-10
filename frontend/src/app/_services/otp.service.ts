import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OtpChallenge, OtpVerification, SendOtpRequest, VerifyOtpRequest } from '../_models/otp.models';
import { SILENT_ERRORS } from '../core/http/api-problem';

@Injectable({ providedIn: 'root' })
export class OtpService {
  private readonly http = inject(HttpClient);
  private readonly quiet = { context: new HttpContext().set(SILENT_ERRORS, true) };

  send(request: SendOtpRequest): Observable<OtpChallenge> {
    return this.http.post<OtpChallenge>('/api/otp/send', request, this.quiet);
  }

  verify(request: VerifyOtpRequest): Observable<OtpVerification> {
    return this.http.post<OtpVerification>('/api/otp/verify', request, this.quiet);
  }
}
