export interface DemoUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly roleId: string;
  readonly status: 'activo' | 'inactivo';
}

export interface DemoUserDraft {
  readonly id?: string;
  readonly name: string;
  readonly email: string;
  readonly roleId: string;
  readonly status: DemoUser['status'];
}

export interface DemoRole {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly permissionIds: readonly string[];
}

export interface DemoRoleDraft {
  readonly id?: string;
  readonly name: string;
  readonly description: string;
  readonly permissionIds: readonly string[];
}

export interface DemoPermission {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly roleIds: readonly string[];
}

export interface DemoPermissionDraft {
  readonly id?: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly roleIds: readonly string[];
}

export interface AccessDemoData {
  readonly users: readonly DemoUser[];
  readonly roles: readonly DemoRole[];
  readonly permissions: readonly DemoPermission[];
}

export type AccessView = 'users' | 'roles' | 'permissions';
export type UserStatusFilter = 'all' | 'activo' | 'inactivo';
