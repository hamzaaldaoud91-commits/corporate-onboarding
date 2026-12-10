import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../toast/toast.service';
import { SILENT_ERRORS } from './api-problem';

export const errorToastInterceptor: HttpInterceptorFn = (request, next) => {
  const toasts = inject(ToastService);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !request.context.get(SILENT_ERRORS)) {
        if (error.status === 0) toasts.error('apiErrors.Network');
        else if (error.status === 500) toasts.error('apiErrors.Server.Unexpected');
      }
      return throwError(() => error);
    }),
  );
};
