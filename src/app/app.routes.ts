import { Routes } from '@angular/router';
import { authGuard, shellRoutes } from '@tinya-code/gas-admin-ui';
import { schemas } from './schemas/registry';

/**
 * With an empty catalog (Fase 0) everything lands on /login.
 * Fase 5: `schemas[0]` becomes the dashboard and the admin shell takes over.
 */
const firstResource = schemas[0]?.id ?? 'login';

export const routes: Routes = [
  // Public campaign (Fase 1): /c/:slug → home + calendar.
  {
    path: 'c/:slug',
    loadComponent: () =>
      import('./features/public/public-layout').then((m) => m.PublicLayout),
    children: [
      {
        path: '',
        loadComponent: () => import('./features/public/home/home').then((m) => m.Home),
      },
      {
        path: 'calendario',
        loadComponent: () =>
          import('./features/public/calendar/calendar-board').then((m) => m.CalendarBoard),
      },
    ],
  },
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
