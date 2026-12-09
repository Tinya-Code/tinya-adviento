import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';

/**
 * Role-based route guard (PLAN-FASES §5.2).
 *
 * Accepts an explicit list of allowed roles or falls back to
 * `route.data['roles']` (matchAny semantics). Redirects unauthorized
 * authenticated users back to the public campaign root.
 */
export function rolesGuard(allowedRoles?: readonly string[]): CanActivateFn {
  return (route) => {
    const orchestrator = inject(AuthOrchestratorService, { optional: true });
    const gasAuth = inject(AuthService, { optional: true });
    const router = inject(Router);

    const required = allowedRoles ?? (route.data?.['roles'] as readonly string[] | undefined) ?? [];
    if (required.length === 0) return true;

    const isAuthenticated = orchestrator?.isAuthenticated() || gasAuth?.isAuthenticated() || false;
    const currentRole = orchestrator?.role() || gasAuth?.role() || '';
    if (isAuthenticated && required.includes(currentRole)) {
      return true;
    }

    return router.createUrlTree(['/c', environment.campaignSlug]);
  };
}
