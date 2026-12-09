import { Routes } from '@angular/router';
import { authGuard, shellRoutes } from '@tinya-code/gas-admin-ui';
import { campaignLiveGuard } from './core/guards/campaign-live.guard';
import { schemas } from './schemas/registry';
import { environment } from '../environments/environment';

/**
 * Public campaign root for this deployment (`/` lands here).
 * The admin engine lives under `/admin/**` behind its own `authGuard`
 * (PLAN-FASES §5.1); nothing redirects to `/login` unless the user asks
 * for it — the public nav carries the "Entrar" button.
 */
const publicRoot = `c/${environment.campaignSlug}`;

/**
 * Wildcard target: the first admin resource once the catalog exists
 * (Fase 5), the public campaign until then.
 */
const fallback = schemas[0] ? `admin/${schemas[0].id}` : publicRoot;

export const routes: Routes = [
  // Public campaign first: the site opens on the calendar, not on login.
  { path: '', pathMatch: 'full', redirectTo: publicRoot },
  {
    path: 'c/:slug',
    canActivate: [campaignLiveGuard],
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
      {
        path: 'cupones',
        loadComponent: () =>
          import('./features/public/wallet/wallet').then((m) => m.Wallet),
      },
    ],
  },
  // QR destination: validation happens against the API (§5.1).
  {
    path: 'v/:code',
    loadComponent: () =>
      import('./features/public/cashier/coupon-view').then((m) => m.CouponView),
  },
  // Closed-campaign landing (target of `campaignLiveGuard`).
  {
    path: 'cerrada',
    loadComponent: () =>
      import('./features/public/closed/campaign-closed').then((m) => m.CampaignClosed),
  },
  {
    path: 'login',
    loadComponent: () => import('@tinya-code/gas-admin-ui').then((m) => m.Login),
  },
  // Admin shell (dueño/superadmin): outside the public layout on purpose.
  {
    path: 'admin',
    canActivate: [authGuard],
    loadChildren: () => shellRoutes,
  },
  { path: '**', redirectTo: fallback },
];
