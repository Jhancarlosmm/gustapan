import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MetricCardComponent } from '../../shared/ui/metric-card/metric-card.component';
import { AccessDemoDataService } from './data/access-demo-data.service';
import {
  AccessDemoData,
  AccessView,
  DemoPermission,
  DemoPermissionDraft,
  DemoRole,
  DemoRoleDraft,
  UserStatusFilter,
  DemoUser,
  DemoUserDraft,
} from './models/access.models';

const EMPTY_ACCESS_DATA: AccessDemoData = {
  users: [],
  roles: [],
  permissions: [],
};
const PAGE_SIZE = 5;

@Component({
  selector: 'app-access',
  imports: [MetricCardComponent, ReactiveFormsModule],
  templateUrl: './access.component.html',
  styleUrl: './access.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessComponent {
  private readonly accessDataService = inject(AccessDemoDataService);
  private readonly formBuilder = inject(FormBuilder);

  readonly accessData = toSignal(this.accessDataService.getAccessData(), {
    initialValue: EMPTY_ACCESS_DATA,
  });
  readonly selectedView = signal<AccessView>('users');
  readonly searchTerm = signal('');
  readonly selectedRoleId = signal('all');
  readonly selectedStatus = signal<UserStatusFilter>('all');
  readonly currentPage = signal(1);
  readonly userFormOpen = signal(false);
  readonly roleFormOpen = signal(false);
  readonly permissionFormOpen = signal(false);
  readonly editingUserId = signal<string | null>(null);
  readonly editingRoleId = signal<string | null>(null);
  readonly editingPermissionId = signal<string | null>(null);
  readonly pendingDeleteUserId = signal<string | null>(null);
  readonly pendingDeleteRoleId = signal<string | null>(null);
  readonly pendingDeletePermissionId = signal<string | null>(null);
  readonly selectedRolePermissionIds = signal<readonly string[]>([]);
  readonly selectedPermissionRoleIds = signal<readonly string[]>([]);
  readonly formError = signal('');
  readonly notice = signal('');

  readonly userForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    roleId: ['', Validators.required],
    status: this.formBuilder.nonNullable.control<DemoUser['status']>('activo'),
  });
  readonly roleForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    description: ['', [Validators.required, Validators.maxLength(160)]],
  });
  readonly permissionForm = this.formBuilder.nonNullable.group({
    code: [
      '',
      [
        Validators.required,
        Validators.pattern(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/),
        Validators.maxLength(80),
      ],
    ],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    description: ['', [Validators.required, Validators.maxLength(160)]],
  });

  readonly filteredUsers = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const roleId = this.selectedRoleId();
    const status = this.selectedStatus();
    return this.accessData().users.filter((user) => {
      const matchesQuery =
        query.length === 0 ||
        user.name.toLocaleLowerCase().includes(query) ||
        user.email.toLocaleLowerCase().includes(query);
      const matchesRole = roleId === 'all' || user.roleId === roleId;
      const matchesStatus = status === 'all' || user.status === status;
      return matchesQuery && matchesRole && matchesStatus;
    });
  });
  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredUsers().length / PAGE_SIZE)),
  );
  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );
  readonly pageUsers = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredUsers().slice(start, start + PAGE_SIZE);
  });
  readonly firstVisibleItem = computed(() =>
    this.filteredUsers().length === 0 ? 0 : (this.currentPage() - 1) * PAGE_SIZE + 1,
  );
  readonly lastVisibleItem = computed(() =>
    Math.min(this.currentPage() * PAGE_SIZE, this.filteredUsers().length),
  );
  readonly activeUsers = computed(
    () => this.accessData().users.filter((user) => user.status === 'activo').length,
  );

  selectView(view: AccessView): void {
    this.cancelForm();
    this.selectedView.set(view);
  }

  updateSearch(searchTerm: string): void {
    this.searchTerm.set(searchTerm);
    this.currentPage.set(1);
  }

  setRoleFilter(roleId: string): void {
    this.selectedRoleId.set(roleId);
    this.currentPage.set(1);
  }

  setStatusFilter(status: UserStatusFilter): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  roleName(roleId: string): string {
    return this.accessData().roles.find((role) => role.id === roleId)?.name ?? 'Sin rol';
  }

  userCountForRole(roleId: string): number {
    return this.accessData().users.filter((user) => user.roleId === roleId).length;
  }

  openNewUser(): void {
    this.editingUserId.set(null);
    this.formError.set('');
    this.userForm.reset({
      name: '',
      email: '',
      roleId: this.accessData().roles[0]?.id ?? '',
      status: 'activo',
    });
    this.userFormOpen.set(true);
    this.closeOtherForms('users');
  }

  editUser(user: DemoUser): void {
    this.editingUserId.set(user.id);
    this.formError.set('');
    this.userForm.reset({
      name: user.name,
      email: user.email,
      roleId: user.roleId,
      status: user.status,
    });
    this.userFormOpen.set(true);
    this.closeOtherForms('users');
  }

  saveUser(): void {
    this.formError.set('');
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    const values = this.userForm.getRawValue();
    const email = values.email.trim().toLocaleLowerCase();
    const editingId = this.editingUserId();
    if (
      this.accessData().users.some(
        (user) => user.id !== editingId && user.email.toLocaleLowerCase() === email,
      )
    ) {
      this.formError.set('Ya existe un usuario de demostración con ese correo.');
      return;
    }

    const draft: DemoUserDraft = { id: editingId ?? undefined, ...values, email, name: values.name.trim() };
    if (!this.accessDataService.saveUser(draft)) {
      this.formError.set('No se pudo guardar el usuario; actualiza la página e inténtalo otra vez.');
      return;
    }

    this.userFormOpen.set(false);
    this.currentPage.set(1);
    this.notice.set(editingId ? 'Usuario actualizado en esta demostración.' : 'Usuario agregado a esta demostración.');
  }

  openNewRole(): void {
    this.editingRoleId.set(null);
    this.formError.set('');
    this.roleForm.reset({ name: '', description: '' });
    this.selectedRolePermissionIds.set([]);
    this.roleFormOpen.set(true);
    this.closeOtherForms('roles');
  }

  editRole(role: DemoRole): void {
    this.editingRoleId.set(role.id);
    this.formError.set('');
    this.roleForm.reset({ name: role.name, description: role.description });
    this.selectedRolePermissionIds.set([...role.permissionIds]);
    this.roleFormOpen.set(true);
    this.closeOtherForms('roles');
  }

  toggleRolePermission(permissionId: string, checked: boolean): void {
    this.selectedRolePermissionIds.update((ids) =>
      checked ? [...new Set([...ids, permissionId])] : ids.filter((id) => id !== permissionId),
    );
  }

  saveRole(): void {
    this.formError.set('');
    if (this.roleForm.invalid) {
      this.roleForm.markAllAsTouched();
      return;
    }

    const values = this.roleForm.getRawValue();
    const name = values.name.trim();
    const editingId = this.editingRoleId();
    if (
      this.accessData().roles.some(
        (role) => role.id !== editingId && role.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      this.formError.set('Ya existe un rol de demostración con ese nombre.');
      return;
    }

    const draft: DemoRoleDraft = {
      id: editingId ?? undefined,
      name,
      description: values.description.trim(),
      permissionIds: this.selectedRolePermissionIds(),
    };
    if (!this.accessDataService.saveRole(draft)) {
      this.formError.set('No se pudo guardar el rol; revisa sus permisos e inténtalo otra vez.');
      return;
    }

    this.roleFormOpen.set(false);
    this.notice.set(editingId ? 'Rol actualizado en esta demostración.' : 'Rol agregado a esta demostración.');
  }

  openNewPermission(): void {
    this.editingPermissionId.set(null);
    this.formError.set('');
    this.permissionForm.reset({ code: '', name: '', description: '' });
    this.selectedPermissionRoleIds.set([]);
    this.permissionFormOpen.set(true);
    this.closeOtherForms('permissions');
  }

  editPermission(permission: DemoPermission): void {
    this.editingPermissionId.set(permission.id);
    this.formError.set('');
    this.permissionForm.reset({
      code: permission.code,
      name: permission.name,
      description: permission.description,
    });
    this.selectedPermissionRoleIds.set([...permission.roleIds]);
    this.permissionFormOpen.set(true);
    this.closeOtherForms('permissions');
  }

  togglePermissionRole(roleId: string, checked: boolean): void {
    this.selectedPermissionRoleIds.update((ids) =>
      checked ? [...new Set([...ids, roleId])] : ids.filter((id) => id !== roleId),
    );
  }

  savePermission(): void {
    this.formError.set('');
    if (this.permissionForm.invalid) {
      this.permissionForm.markAllAsTouched();
      return;
    }

    const values = this.permissionForm.getRawValue();
    const code = values.code.trim().toLocaleLowerCase();
    const editingId = this.editingPermissionId();
    if (
      this.accessData().permissions.some(
        (permission) => permission.id !== editingId && permission.code.toLocaleLowerCase() === code,
      )
    ) {
      this.formError.set('Ya existe un permiso de demostración con ese código.');
      return;
    }

    const draft: DemoPermissionDraft = {
      id: editingId ?? undefined,
      code,
      name: values.name.trim(),
      description: values.description.trim(),
      roleIds: this.selectedPermissionRoleIds(),
    };
    if (!this.accessDataService.savePermission(draft)) {
      this.formError.set('No se pudo guardar el permiso; revisa sus roles asociados e inténtalo otra vez.');
      return;
    }

    this.permissionFormOpen.set(false);
    this.notice.set(
      editingId ? 'Permiso actualizado en esta demostración.' : 'Permiso agregado a esta demostración.',
    );
  }

  cancelForm(): void {
    this.userFormOpen.set(false);
    this.roleFormOpen.set(false);
    this.permissionFormOpen.set(false);
    this.formError.set('');
  }

  requestUserDelete(id: string): void {
    this.pendingDeleteUserId.set(id);
  }

  cancelUserDelete(): void {
    this.pendingDeleteUserId.set(null);
  }

  confirmUserDelete(): void {
    const id = this.pendingDeleteUserId();
    if (id === null || !this.accessDataService.deleteUser(id)) {
      this.formError.set('No se pudo eliminar el usuario; actualiza la página e inténtalo otra vez.');
      return;
    }
    this.pendingDeleteUserId.set(null);
    this.currentPage.set(1);
    this.notice.set('Usuario eliminado de esta demostración.');
  }

  requestRoleDelete(id: string): void {
    this.pendingDeleteRoleId.set(id);
  }

  cancelRoleDelete(): void {
    this.pendingDeleteRoleId.set(null);
  }

  confirmRoleDelete(): void {
    const id = this.pendingDeleteRoleId();
    if (id === null) {
      return;
    }
    if (!this.accessDataService.deleteRole(id)) {
      this.formError.set('No se puede eliminar un rol asignado a usuarios.');
      return;
    }

    this.pendingDeleteRoleId.set(null);
    if (this.selectedRoleId() === id) {
      this.setRoleFilter('all');
    }
    this.notice.set('Rol eliminado de esta demostración.');
    this.formError.set('');
  }

  requestPermissionDelete(id: string): void {
    this.pendingDeletePermissionId.set(id);
  }

  cancelPermissionDelete(): void {
    this.pendingDeletePermissionId.set(null);
  }

  confirmPermissionDelete(): void {
    const id = this.pendingDeletePermissionId();
    if (id === null || !this.accessDataService.deletePermission(id)) {
      this.formError.set('No se pudo eliminar el permiso; actualiza la página e inténtalo otra vez.');
      return;
    }
    this.pendingDeletePermissionId.set(null);
    this.notice.set('Permiso eliminado de esta demostración.');
    this.formError.set('');
  }

  permissionsForRole(role: DemoRole): readonly string[] {
    return this.accessData()
      .permissions.filter((permission) => role.permissionIds.includes(permission.id))
      .map((permission) => permission.name);
  }

  roleNamesForPermission(roleIds: readonly string[]): readonly string[] {
    return this.accessData()
      .roles.filter((role) => roleIds.includes(role.id))
      .map((role) => role.name);
  }

  private closeOtherForms(active: AccessView): void {
    if (active !== 'users') this.userFormOpen.set(false);
    if (active !== 'roles') this.roleFormOpen.set(false);
    if (active !== 'permissions') this.permissionFormOpen.set(false);
  }
}
