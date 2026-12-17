import { Routes } from '@angular/router';
import { shellRoutes } from '@tinya-code/gas-admin-ui';
import { campaignLiveGuard } from './core/guards/campaign-live.guard';
import { publicAuthGuard } from './core/guards/public-auth.guard';
import { rolesGuard } from './core/guards/roles.guard';
import { sessionAuthGuard } from './core/guards/session-auth.guard';
import { tenantGuard } from './core/guards/tenant.guard';

/**
 * The admin engine lives under `/admin/**` behind its own `authGuard`
 * (PLAN-FASES §5.1); nothing redirects to `/login` unless the user asks
 * for it — the public nav carries the "Entrar" button.
 *
 * multi-tenant-links S1+S2: there is NO default business. The site opens
 * on the landing (its own local config) and the tenant comes only from
 * the `/c/:slug` path prefix.
 */
export const routes: Routes = [
  // The site opens on the landing, not on a business: `/` renders the
  // landing without a slug (no business context, no client login CTA).
  // The landing renders from its own local config and never loads the
  // campaign; the live check runs when the visitor enters the calendar.
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/landing/landing-page').then(
        (m) => m.LandingPageComponent,
      ),
  },
  {
    path: 'c/:slug',
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/landing/landing-page').then(
            (m) => m.LandingPageComponent,
          ),
      },
      {
        path: '',
        canActivate: [campaignLiveGuard, publicAuthGuard],
        loadComponent: () =>
          import('./features/public/layout/public-layout').then((m) => m.PublicLayoutComponent),
        children: [
          {
            path: 'calendario',
            loadComponent: () =>
              import('./pages/calendar/calendar-board').then((m) => m.CalendarBoardComponent),
          },
          {
            path: 'cupones',
            loadComponent: () =>
              import('./pages/wallet/wallet').then((m) => m.WalletComponent),
          },
        ],
      },
    ],
  },
  // QR destination: validation happens against the API (§5.1).
  {
    path: 'v/:code',
    loadComponent: () =>
      import('./pages/cashier/coupon-view').then((m) => m.CouponViewComponent),
  },
  // Admin shell (dueño/superadmin): outside the public layout on purpose.
  {
    path: 'admin',
    canActivate: [sessionAuthGuard, rolesGuard(['admin', 'superadmin']), tenantGuard],
    loadChildren: () => shellRoutes,
  },
  // Superadmin shell (devs): manages tenants and admin accounts.
  // The `Negocio` selector lives above the sidebar (package chrome, S3);
  // without an active scope the `scope: 'tenant'` views stay behind their gate.
  {
    path: 'super',
    canActivate: [sessionAuthGuard, rolesGuard(['superadmin'])],
    children: shellRoutes,
  },
  // Unknown URLs fall back to the landing, never to a business.
  { path: '**', redirectTo: '' },
];
