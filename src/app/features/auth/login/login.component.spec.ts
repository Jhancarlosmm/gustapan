import { TestBed } from '@angular/core/testing';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
    }).compileComponents();
  });

  it('shows field validation and does not report a demo login for invalid data', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;

    component.submit();
    fixture.detectChanges();

    expect(component.loginForm.controls.email.touched).toBe(true);
    expect(component.loginForm.controls.password.touched).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });

  it('clearly reports local-only validation when valid fields are submitted', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    component.loginForm.setValue({
      email: 'demo@gustapan.local',
      password: 'demo-password',
    });

    component.submit();
    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;
    expect(status.textContent).toContain('No se inició sesión');
    expect(status.textContent).toContain('enviaron credenciales');
  });
});
