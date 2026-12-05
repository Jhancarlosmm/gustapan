import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  AccessDemoData,
  DemoPermission,
  DemoPermissionDraft,
  DemoRole,
  DemoRoleDraft,
  DemoUser,
  DemoUserDraft,
} from '../models/access.models';

const DEMO_ACCESS_DATA: AccessDemoData = {
  roles: [
    {
      id: 'role-admin',
      name: 'Administración',
      description: 'Consulta general del panel demostrativo.',
      permissionIds: ['perm-products-read', 'perm-movements-read', 'perm-movements-write', 'perm-users-read', 'perm-roles-read'],
    },
    {
      id: 'role-inventory',
      name: 'Inventario',
      description: 'Consulta de productos y registro de movimientos demostrativos.',
      permissionIds: ['perm-products-read', 'perm-movements-read', 'perm-movements-write'],
    },
    {
      id: 'role-production',
      name: 'Producción',
      description: 'Consulta de productos y registro de salidas de ejemplo.',
      permissionIds: ['perm-products-read', 'perm-movements-read', 'perm-movements-write'],
    },
    {
      id: 'role-viewer',
      name: 'Consulta',
      description: 'Consulta de productos y movimientos de ejemplo.',
      permissionIds: ['perm-products-read', 'perm-movements-read'],
    },
  ],
  permissions: [
    {
      id: 'perm-products-read',
      code: 'products.read',
      name: 'Consultar productos',
      description: 'Ver catálogo, categorías y existencias de demostración.',
      roleIds: ['role-admin', 'role-inventory', 'role-production', 'role-viewer'],
    },
    {
      id: 'perm-movements-read',
      code: 'movements.read',
      name: 'Consultar movimientos',
      description: 'Ver el historial y las alertas de stock demostrativos.',
      roleIds: ['role-admin', 'role-inventory', 'role-production', 'role-viewer'],
    },
    {
      id: 'perm-movements-write',
      code: 'movements.write',
      name: 'Registrar movimientos',
      description: 'Registrar entradas y salidas en la simulación local.',
      roleIds: ['role-admin', 'role-inventory', 'role-production'],
    },
    {
      id: 'perm-users-read',
      code: 'users.read',
      name: 'Consultar usuarios',
      description: 'Ver el listado ficticio de usuarios.',
      roleIds: ['role-admin'],
    },
    {
      id: 'perm-roles-read',
      code: 'roles.read',
      name: 'Consultar roles y permisos',
      description: 'Ver roles y sus permisos descriptivos de ejemplo.',
      roleIds: ['role-admin'],
    },
  ],
  users: [
    { id: 'demo-user-001', name: 'Usuario Demo 01', email: 'usuario01@example.test', roleId: 'role-admin', status: 'activo' },
    { id: 'demo-user-002', name: 'Usuario Demo 02', email: 'usuario02@example.test', roleId: 'role-inventory', status: 'activo' },
    { id: 'demo-user-003', name: 'Usuario Demo 03', email: 'usuario03@example.test', roleId: 'role-production', status: 'activo' },
    { id: 'demo-user-004', name: 'Usuario Demo 04', email: 'usuario04@example.test', roleId: 'role-viewer', status: 'inactivo' },
    { id: 'demo-user-005', name: 'Usuario Demo 05', email: 'usuario05@example.test', roleId: 'role-inventory', status: 'activo' },
    { id: 'demo-user-006', name: 'Usuario Demo 06', email: 'usuario06@example.test', roleId: 'role-production', status: 'activo' },
    { id: 'demo-user-007', name: 'Usuario Demo 07', email: 'usuario07@example.test', roleId: 'role-viewer', status: 'activo' },
    { id: 'demo-user-008', name: 'Usuario Demo 08', email: 'usuario08@example.test', roleId: 'role-inventory', status: 'inactivo' },
  ],
};

@Injectable({ providedIn: 'root' })
export class AccessDemoDataService {
  private readonly accessData = new BehaviorSubject<AccessDemoData>(DEMO_ACCESS_DATA);
  private nextUserNumber = DEMO_ACCESS_DATA.users.length + 1;
  private nextRoleNumber = DEMO_ACCESS_DATA.roles.length + 1;
  private nextPermissionNumber = DEMO_ACCESS_DATA.permissions.length + 1;

  getAccessData(): Observable<AccessDemoData> {
    return this.accessData.asObservable();
  }

  saveUser(draft: DemoUserDraft): boolean {
    const data = this.accessData.value;
    if (draft.id && !data.users.some((user) => user.id === draft.id)) {
      return false;
    }

    const user: DemoUser = {
      ...draft,
      id: draft.id ?? `demo-user-${String(this.nextUserNumber++).padStart(3, '0')}`,
    };
    this.accessData.next({
      ...data,
      users: draft.id
        ? data.users.map((current) => (current.id === draft.id ? user : current))
        : [...data.users, user],
    });
    return true;
  }

  deleteUser(id: string): boolean {
    const data = this.accessData.value;
    if (!data.users.some((user) => user.id === id)) {
      return false;
    }
    this.accessData.next({
      ...data,
      users: data.users.filter((user) => user.id !== id),
    });
    return true;
  }

  saveRole(draft: DemoRoleDraft): boolean {
    const data = this.accessData.value;
    if (
      (draft.id && !data.roles.some((role) => role.id === draft.id)) ||
      draft.permissionIds.some(
        (permissionId) => !data.permissions.some((permission) => permission.id === permissionId),
      )
    ) {
      return false;
    }

    const role: DemoRole = {
      ...draft,
      id: draft.id ?? `demo-role-${String(this.nextRoleNumber++).padStart(3, '0')}`,
    };
    const roles = draft.id
      ? data.roles.map((current) => (current.id === draft.id ? role : current))
      : [...data.roles, role];
    const permissions = data.permissions.map((permission) => {
      const roleIds = permission.roleIds.filter((roleId) => roleId !== role.id);
      return draft.permissionIds.includes(permission.id)
        ? { ...permission, roleIds: [...roleIds, role.id] }
        : { ...permission, roleIds };
    });

    this.accessData.next({ ...data, roles, permissions });
    return true;
  }

  deleteRole(id: string): boolean {
    const data = this.accessData.value;
    if (
      !data.roles.some((role) => role.id === id) ||
      data.users.some((user) => user.roleId === id)
    ) {
      return false;
    }

    this.accessData.next({
      ...data,
      roles: data.roles.filter((role) => role.id !== id),
      permissions: data.permissions.map((permission) => ({
        ...permission,
        roleIds: permission.roleIds.filter((roleId) => roleId !== id),
      })),
    });
    return true;
  }

  savePermission(draft: DemoPermissionDraft): boolean {
    const data = this.accessData.value;
    if (
      (draft.id && !data.permissions.some((permission) => permission.id === draft.id)) ||
      draft.roleIds.some((roleId) => !data.roles.some((role) => role.id === roleId))
    ) {
      return false;
    }

    const permission: DemoPermission = {
      ...draft,
      id: draft.id ?? `demo-permission-${String(this.nextPermissionNumber++).padStart(3, '0')}`,
    };
    const permissions = draft.id
      ? data.permissions.map((current) => (current.id === draft.id ? permission : current))
      : [...data.permissions, permission];
    const roles = data.roles.map((role) => {
      const permissionIds = role.permissionIds.filter((id) => id !== permission.id);
      return draft.roleIds.includes(role.id)
        ? { ...role, permissionIds: [...permissionIds, permission.id] }
        : { ...role, permissionIds };
    });

    this.accessData.next({ ...data, roles, permissions });
    return true;
  }

  deletePermission(id: string): boolean {
    const data = this.accessData.value;
    if (!data.permissions.some((permission) => permission.id === id)) {
      return false;
    }

    this.accessData.next({
      ...data,
      permissions: data.permissions.filter((permission) => permission.id !== id),
      roles: data.roles.map((role) => ({
        ...role,
        permissionIds: role.permissionIds.filter((permissionId) => permissionId !== id),
      })),
    });
    return true;
  }
}
