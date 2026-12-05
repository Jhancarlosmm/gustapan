import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorResponse {
  readonly error?: {
    readonly message?: unknown;
  };
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    if (typeof body === 'object' && body !== null && 'error' in body) {
      const message = (body as ApiErrorResponse).error?.message;
      if (typeof message === 'string') {
        return message;
      }
    }
  }

  return fallback;
}
