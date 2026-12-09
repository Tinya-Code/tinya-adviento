import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { authGuard } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';

/**
 * Auth guard that respects `AuthOrchestratorService.useMocks()` in dev
 * and delegates to `gas-admin-ui`'s `authGuard` in real API mode.
 */
export const sessionAuthGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthOrchestratorService);
  if (auth.useMocks()) {
    if (auth.isAuthenticated()) return true;
    return inject(Router).createUrlTree(['/c', environment.campaignSlug]);
  }
  return authGuard(route, state);
};
