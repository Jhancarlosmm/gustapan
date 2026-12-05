import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { API_BASE_URL } from '../http/api-base-url';
import { apiErrorMessage } from '../http/api-error-message';
import { AuthUser, LoginCredentials } from './auth.models';

interface LoginResponse {
  readonly user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser = signal<AuthUser | null>(null);
  readonly sessionError = signal('');

  checkSession(): Observable<AuthUser | null> {
    this.sessionError.set('');
    return this.http.get<AuthUser>(`${API_BASE_URL}/auth/session`).pipe(
      tap((user) => this.currentUser.set(user)),
      catchError((error: unknown) => {
        this.currentUser.set(null);
        if (error instanceof HttpErrorResponse && error.status === 401) {
          return of(null);
        }
        this.sessionError.set(
          apiErrorMessage(error, 'No se pudo validar la sesión. Comprueba la conexión con la API.'),
        );
        return of(null);
      }),
    );
  }

  login(credentials: LoginCredentials): Observable<AuthUser> {
    this.sessionError.set('');
    return this.http.post<LoginResponse>(`${API_BASE_URL}/auth/login`, credentials).pipe(
      map((response) => response.user),
      tap((user) => this.currentUser.set(user)),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/auth/logout`, {}).pipe(
      tap(() => this.currentUser.set(null)),
    );
  }
}
