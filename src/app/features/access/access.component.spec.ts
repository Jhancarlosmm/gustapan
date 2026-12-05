import { TestBed } from '@angular/core/testing';
import { AccessComponent } from './access.component';

describe('AccessComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccessComponent],
    }).compileComponents();
  });

  it('filters demo users by search, role, and status and resets the page', () => {
    const fixture = TestBed.createComponent(AccessComponent);
    const component = fixture.componentInstance;

    component.setRoleFilter('role-inventory');
    component.setStatusFilter('activo');
    expect(component.filteredUsers().map((user) => user.id)).toEqual([
      'demo-user-002',
      'demo-user-005',
    ]);

    component.setPage(2);
    component.updateSearch('usuario05');
    expect(component.currentPage()).toBe(1);
    expect(component.filteredUsers().map((user) => user.id)).toEqual(['demo-user-005']);
  });

  it('shows role permission relationships as demo-only metadata', () => {
    const fixture = TestBed.createComponent(AccessComponent);
    const component = fixture.componentInstance;
    const inventoryRole = component.accessData().roles.find((role) => role.id === 'role-inventory');

    expect(inventoryRole).toBeTruthy();
    expect(component.roleNamesForPermission(['role-admin', 'role-viewer'])).toEqual([
      'Administración',
      'Consulta',
    ]);

    if (!inventoryRole) {
      throw new Error('Expected the seeded demo role to exist.');
    }

    expect(component.permissionsForRole(inventoryRole)).toContain('Registrar movimientos');
  });

  it('creates and edits demo users while rejecting duplicate email addresses', () => {
    const fixture = TestBed.createComponent(AccessComponent);
    const component = fixture.componentInstance;

    component.openNewUser();
    component.userForm.setValue({
      name: 'Usuario temporal',
      email: 'temp@example.test',
      roleId: 'role-viewer',
      status: 'activo',
    });
    component.saveUser();

    const user = component.accessData().users.find((item) => item.email === 'temp@example.test');
    expect(user).toBeTruthy();

    if (!user) {
      throw new Error('Expected the demo user to be created.');
    }

    component.editUser(user);
    component.userForm.controls.status.setValue('inactivo');
    component.saveUser();
    expect(component.accessData().users.find((item) => item.id === user.id)?.status).toBe('inactivo');

    component.openNewUser();
    component.userForm.setValue({
      name: 'Correo duplicado',
      email: 'temp@example.test',
      roleId: 'role-viewer',
      status: 'activo',
    });
    component.saveUser();
    expect(component.formError()).toContain('Ya existe un usuario');
  });

  it('keeps role-permission assignments consistent and protects roles assigned to users', () => {
    const fixture = TestBed.createComponent(AccessComponent);
    const component = fixture.componentInstance;

    component.openNewRole();
    component.roleForm.setValue({
      name: 'Rol temporal',
      description: 'Rol para una prueba local.',
    });
    component.toggleRolePermission('perm-products-read', true);
    component.saveRole();

    const role = component.accessData().roles.find((item) => item.name === 'Rol temporal');
    expect(role?.permissionIds).toContain('perm-products-read');
    expect(component.accessData().permissions.find((permission) => permission.id === 'perm-products-read')?.roleIds)
      .toContain(role?.id);

    component.requestRoleDelete('role-admin');
    component.confirmRoleDelete();
    expect(component.formError()).toContain('asignado a usuarios');
    expect(component.accessData().roles.some((item) => item.id === 'role-admin')).toBe(true);

    if (!role) {
      throw new Error('Expected the demo role to be created.');
    }

    component.requestRoleDelete(role.id);
    component.confirmRoleDelete();
    expect(component.accessData().roles.some((item) => item.id === role.id)).toBe(false);
  });

  it('creates and removes demo permissions without leaving stale role references', () => {
    const fixture = TestBed.createComponent(AccessComponent);
    const component = fixture.componentInstance;

    component.openNewPermission();
    component.permissionForm.setValue({
      code: 'demo.audit',
      name: 'Consultar auditoría',
      description: 'Permiso ficticio para una prueba.',
    });
    component.togglePermissionRole('role-viewer', true);
    component.savePermission();

    const permission = component.accessData().permissions.find((item) => item.code === 'demo.audit');
    expect(permission?.roleIds).toContain('role-viewer');
    expect(component.accessData().roles.find((role) => role.id === 'role-viewer')?.permissionIds)
      .toContain(permission?.id);

    if (!permission) {
      throw new Error('Expected the demo permission to be created.');
    }

    component.requestPermissionDelete(permission.id);
    component.confirmPermissionDelete();
    expect(component.accessData().permissions.some((item) => item.id === permission.id)).toBe(false);
    expect(component.accessData().roles.find((role) => role.id === 'role-viewer')?.permissionIds)
      .not.toContain(permission.id);
  });
});
