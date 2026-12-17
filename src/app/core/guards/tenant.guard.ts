import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';

/**
 * Defense-in-depth tenant guard (PLAN-FASES §5.2).
 *
 * Reads the single auth implementation (`AuthService`) directly: the
 * orchestrator delegates to it, so there is exactly one source of truth
 * (S3 of `odd/tasks/unify-auth.md`).
 *
 * The backend API enforces `tenantId` from the verified token on every request;
 * this guard prevents rendering admin screens when the session lacks a valid
 * tenant binding (superadmins are exempt and can manage all tenants).
 */
export const tenantGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/']);
  }

  if (auth.role() === 'superadmin') {
    return true;
  }

  const user = auth.user() as
    | (Record<string, unknown> & { tenantId?: string; campaignSlug?: string })
    | null;
  const userTenantId = typeof user?.tenantId === 'string' ? user.tenantId.trim() : '';
  // multi-tenant-links S8: a denied admin returns to ITS OWN business when
  // the session carries the slug; without one there is no default → landing.
  const campaignSlug =
    typeof user?.campaignSlug === 'string' ? user.campaignSlug.trim() : '';
  const home = campaignSlug ? ['/c', campaignSlug] : ['/'];

  if (!userTenantId) {
    return router.createUrlTree(home);
  }

  const routeTenantId = route.paramMap.get('tenantId');
  if (routeTenantId && routeTenantId !== userTenantId) {
    return router.createUrlTree(home);
  }

  return true;
};
