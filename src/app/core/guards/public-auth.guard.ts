import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';

/**
 * Protects `/c/:slug/calendario` and `/c/:slug/cupones` so unauthenticated
 * visitors cannot bypass the Login Modal by navigating directly by URL.
 */
export const publicAuthGuard: CanActivateFn = (route) => {
  const auth = inject(AuthOrchestratorService);
  if (auth.isAuthenticated()) {
    return true;
  }

  const slug =
    route.paramMap.get('slug') ??
    route.parent?.paramMap.get('slug') ??
    environment.campaignSlug;
  return inject(Router).createUrlTree(['/c', slug]);
};
