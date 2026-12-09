import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';

/**
 * Defense-in-depth tenant guard (PLAN-FASES §5.2).
 *
 * The backend API enforces `tenantId` from the verified token on every request;
 * this guard prevents rendering admin screens when the session lacks a valid
 * tenant binding (superadmins are exempt and can manage all tenants).
 */
export const tenantGuard: CanActivateFn = (route) => {
  const orchestrator = inject(AuthOrchestratorService, { optional: true });
  const gasAuth = inject(AuthService, { optional: true });
  const router = inject(Router);

  const isAuthenticated = orchestrator?.isAuthenticated() || gasAuth?.isAuthenticated() || false;
  if (!isAuthenticated) {
    return router.createUrlTree(['/c', environment.campaignSlug]);
  }

  const role = orchestrator?.role() || gasAuth?.role() || '';
  if (role === 'superadmin') {
    return true;
  }

  const user = (orchestrator?.user() ?? gasAuth?.user() ?? null) as
    | (Record<string, unknown> & { tenantId?: string })
    | null;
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
