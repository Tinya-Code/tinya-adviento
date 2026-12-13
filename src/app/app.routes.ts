import { Routes } from '@angular/router';
import { shellRoutes } from '@tinya-code/gas-admin-ui';
import { campaignLiveGuard } from './core/guards/campaign-live.guard';
import { publicAuthGuard } from './core/guards/public-auth.guard';
import { rolesGuard } from './core/guards/roles.guard';
import { sessionAuthGuard } from './core/guards/session-auth.guard';
import { tenantGuard } from './core/guards/tenant.guard';
import { SuperadminTopbarComponent } from './features/super/superadmin-topbar';
import { environment } from '../environments/environment';

/**
 * Public campaign root for this deployment (`/` lands here).
 * The admin engine lives under `/admin/**` behind its own `authGuard`
 * (PLAN-FASES §5.1); nothing redirects to `/login` unless the user asks
 * for it — the public nav carries the "Entrar" button.
 */
const publicRoot = `c/${environment.campaignSlug}`;

export const routes: Routes = [
  // Public campaign first: the site opens on the calendar, not on login.
  // The landing renders from its own local config and never loads the
  // campaign; the live check runs when the visitor enters the calendar.
  { path: '', pathMatch: 'full', redirectTo: publicRoot },
  {
    path: 'c/:slug',
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/landing/landing-page/landing-page').then(
            (m) => m.LandingPageComponent,
          ),
      },
      {
        path: '',
        canActivate: [campaignLiveGuard, publicAuthGuard],
        loadComponent: () =>
          import('./pages/public-layout').then((m) => m.PublicLayoutComponent),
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
  {
    path: 'login',
    loadComponent: () => import('@tinya-code/gas-admin-ui').then((m) => m.Login),
  },
  // Login dedicado del cliente: solo teléfono.
  {
    path: 'cliente/login',
    loadComponent: () =>
      import('./pages/client-login/client-login').then(
        (m) => m.ClientLoginComponent,
      ),
  },
  // Admin shell (dueño/superadmin): outside the public layout on purpose.
  {
    path: 'admin',
    canActivate: [sessionAuthGuard, rolesGuard(['admin', 'superadmin']), tenantGuard],
    loadChildren: () => shellRoutes,
  },
  // Superadmin shell (devs): manages tenants and admin accounts.
  // The `Negocio` selector wraps the shell routes; without an active tenant
  // the `requiresTenant` views stay hidden (S2).
  {
    path: 'super',
    canActivate: [sessionAuthGuard, rolesGuard(['superadmin'])],
    component: SuperadminTopbarComponent,
    children: shellRoutes,
  },
  { path: '**', redirectTo: publicRoot },
];
