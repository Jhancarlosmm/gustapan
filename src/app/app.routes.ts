import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((module) => module.LoginComponent),
    title: 'Iniciar sesión | GUSTAPAN',
  },
  {
    path: '',
    loadComponent: () =>
      import('./layouts/app-layout/app-layout.component').then(
        (module) => module.AppLayoutComponent,
      ),
    canActivateChild: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (module) => module.DashboardComponent,
          ),
        title: 'Dashboard | GUSTAPAN',
      },
      {
        path: 'productos',
        loadComponent: () =>
          import('./features/catalog/catalog.component').then(
            (module) => module.CatalogComponent,
          ),
        title: 'Productos y categorías | GUSTAPAN',
      },
      {
        path: 'movimientos',
        loadComponent: () =>
          import('./features/inventory/inventory.component').then(
            (module) => module.InventoryComponent,
          ),
        title: 'Movimientos de inventario | GUSTAPAN',
      },
      {
        path: 'administracion/usuarios',
        loadComponent: () =>
          import('./features/access/access.component').then(
            (module) => module.AccessComponent,
          ),
        title: 'Usuarios, roles y permisos | GUSTAPAN',
      },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
