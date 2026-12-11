import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';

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
    return router.createUrlTree(['/c', environment.campaignSlug]);
  }

  if (auth.role() === 'superadmin') {
    return true;
  }

  const user = auth.user() as (Record<string, unknown> & { tenantId?: string }) | null;
  const userTenantId = typeof user?.tenantId === 'string' ? user.tenantId.trim() : '';
  if (!userTenantId) {
    return router.createUrlTree(['/c', environment.campaignSlug]);
  }

  const routeTenantId = route.paramMap.get('tenantId');
  if (routeTenantId && routeTenantId !== userTenantId) {
    return router.createUrlTree(['/c', environment.campaignSlug]);
  }

  return true;
};
