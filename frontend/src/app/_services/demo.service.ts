import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { DemoState } from '../_models/demo.models';
import { SILENT_ERRORS } from '../core/http/api-problem';

@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly http = inject(HttpClient);
  private readonly quiet = { context: new HttpContext().set(SILENT_ERRORS, true) };

  readonly state = signal<DemoState | null>(null);

  refresh(): Observable<DemoState | null> {
    return this.http.get<DemoState>('/api/demo', this.quiet).pipe(
      catchError(() => of(null)),
      tap((state) => this.state.set(state)),
    );
  }

  setSubmissionFailure(enabled: boolean): Observable<DemoState> {
    return this.http
      .put<DemoState>('/api/demo/submission-failure', { enabled }, this.quiet)
      .pipe(tap((state) => this.state.set(state)));
  }

  reset(): Observable<void> {
    return this.http.post<void>('/api/demo/reset', {}, this.quiet);
  }
}
