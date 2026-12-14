import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';

/**
 * Protects `/c/:slug/calendario` and `/c/:slug/cupones` so unauthenticated
 * visitors cannot bypass the Login Modal by navigating directly by URL.
 *
 * Two authenticated identities may pass:
 * - the CLIENT phone session (`session_token` written by `POST /auth/login/phone`);
 *   the package AuthService only knows `admin.session.token` and can never
 *   see this session, so the guard checks it directly;
 * - the package's admin session (orchestrator delegation), preserving the
 *   access admins had before the client session existed.
 */
export const publicAuthGuard: CanActivateFn = (route) => {
  const auth = inject(AuthOrchestratorService);
  if (sessionStorage.getItem('session_token') || auth.isAuthenticated()) {
    return true;
  }

  const slug =
    route.paramMap.get('slug') ??
    route.parent?.paramMap.get('slug') ??
    environment.campaignSlug;
  return inject(Router).createUrlTree(['/c', slug]);
};
