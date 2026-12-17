import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';

/**
 * Role-based route guard (PLAN-FASES §5.2).
 *
 * Reads the single auth implementation (`AuthService`) directly: the
 * orchestrator delegates to it, so there is exactly one source of truth
 * (S3 of `odd/tasks/unify-auth.md`).
 *
 * Accepts an explicit list of allowed roles or falls back to
 * `route.data['roles']` (matchAny semantics). Redirects unauthorized
 * authenticated users back to their own business when the session carries
 * `campaignSlug` (multi-tenant-links S8), or to the landing without one.
 */
export function rolesGuard(allowedRoles?: readonly string[]): CanActivateFn {
  return (route) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const required = allowedRoles ?? (route.data?.['roles'] as readonly string[] | undefined) ?? [];
    if (required.length === 0) return true;

    if (auth.isAuthenticated() && required.includes(auth.role())) {
      return true;
    }

    const user = auth.user() as
      | (Record<string, unknown> & { campaignSlug?: string })
      | null;
    const campaignSlug =
      typeof user?.campaignSlug === 'string' ? user.campaignSlug.trim() : '';
    return router.createUrlTree(campaignSlug ? ['/c', campaignSlug] : ['/']);
  };
}
