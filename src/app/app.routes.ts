import { Routes } from '@angular/router';
import { authGuard, shellRoutes } from '@tinya-code/gas-admin-ui';
import { schemas } from './schemas/registry';

/**
 * With an empty catalog (Fase 0) everything lands on /login.
 * Fase 5: `schemas[0]` becomes the dashboard and the admin shell takes over.
 */
const firstResource = schemas[0]?.id ?? 'login';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: firstResource },
  {
    path: 'login',
    loadComponent: () => import('@tinya-code/gas-admin-ui').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadChildren: () => shellRoutes,
  },
  { path: '**', redirectTo: firstResource },
];
