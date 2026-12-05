import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  it('validates required fields without sending a request', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;

    component.submit();

    expect(component.loginForm.controls.email.touched).toBe(true);
    expect(component.loginForm.controls.password.touched).toBe(true);
    expect(http.match(() => true)).toHaveLength(0);
  });

  it('starts a server session and navigates to the dashboard', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    component.loginForm.setValue({
      email: 'admin@example.test',
      password: 'a-secure-test-password',
    });

    component.submit();
    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    request.flush({
      user: { id: '1', email: 'admin@example.test', fullName: 'Administrador' },
    });

    expect(TestBed.inject(AuthService).currentUser()?.fullName).toBe('Administrador');
    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
    expect(component.isSubmitting()).toBe(false);
  });

  it('shows the API error when credentials are rejected', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    component.loginForm.setValue({
      email: 'admin@example.test',
      password: 'wrong-password',
    });

    component.submit();
    http.expectOne('/api/auth/login').flush(
      { error: { code: 'INVALID_CREDENTIALS', message: 'El correo o la contraseña no son válidos.' } },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(component.authError()).toContain('no son válidos');
    expect(component.isSubmitting()).toBe(false);
  });
});
