import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';
import {
  clearClientSession,
  extractRenewedToken,
  getTenantIdForSlug,
  rememberCampaignTenant,
  resolveClientToken,
  rotateClientSession,
  setClientSession,
} from '../auth/client-sessions';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';
import { CampaignStore } from '../state/campaign.store';

/**
 * Protects `/c/:slug/calendario` and `/c/:slug/cupones` so unauthenticated
 * visitors cannot bypass the Login Modal by navigating directly by URL.
 *
 * Two authenticated identities may pass:
 * - the CLIENT phone session (`session_token` written by `POST /auth/login/phone`);
 *   the package AuthService only knows `admin.session.token` and can never
 *   see this session, so the guard checks it directly. S9: a non-empty token
 *   is NOT trusted blindly — it is confirmed with `GET /auth/me` (Bearer);
 *   a rejected token (401/403) is cleared and the visitor is redirected to
 *   the campaign root. A network failure is not proof of invalidity: the
 *   token is kept and the visitor passes (the page needs the API anyway).
 * - the package's admin session (orchestrator delegation): already validated
 *   by `AuthService.restore()` on boot, so it passes without an extra trip.
 *
 * Mock mode (`environment.useMocks`) has no backend to ask: local check only.
 */
export const publicAuthGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthOrchestratorService);
  const router = inject(Router);
  const store = inject(CampaignStore);

  // multi-tenant-links S1+S2: the slug comes only from the route. Without
  // a slug there is no tenant context → the landing at `/`.
  const slug =
    route.paramMap.get('slug') ?? route.parent?.paramMap.get('slug');
  const redirect = () =>
    slug ? router.createUrlTree(['/c', slug]) : router.createUrlTree(['/']);

  // Admin session: validated at restore() — no extra trip (S9).
  if (auth.isAuthenticated()) {
    return true;
  }

  const loadedCampaign = store.campaign();
  const knownTenant =
    (loadedCampaign && loadedCampaign.slug === slug ? loadedCampaign.tenantId : undefined) ??
    getTenantIdForSlug(slug);
  const token = resolveClientToken({ tenantId: knownTenant, slug });
  if (!token) {
    return redirect();
  }

  // Mock mode: no backend to ask — keep the local check.
  if (environment.useMocks) {
    return true;
  }

  try {
    const res = await fetch(`${inject(API_URL)}/auth/me`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      // adviento-config-cleanup S8: a session of ANOTHER business must not
      // open this URL — compare the session tenant with the tenant of the
      // campaign loaded for this slug. Both-present rule, same semantics
      // as the S11a gate on the API: legacy/unknown tenants never block.
      const body = (await res.json().catch(() => null)) as {
        user?: { tenantId?: string };
        meta?: { renewedToken?: string };
      } | null;
      const renewed = extractRenewedToken(res, body);
      const activeToken = renewed ?? token;
      const sessionTenant = body?.user?.tenantId;
      if (slug) await store.ensureLoaded(slug).catch(() => {});
      // Review R4: a FAILED load keeps the previous campaign (possibly
      // another slug's) in the store — comparing against that stale tenant
      // would destroy a valid session. Only THIS route's campaign counts.
      const campaign = store.campaign();
      const campaignTenant =
        campaign && campaign.slug === slug ? campaign.tenantId : undefined;
      if (campaignTenant) {
        rememberCampaignTenant({ slug, campaignId: campaign?.id, tenantId: campaignTenant });
      }
      if (sessionTenant && campaignTenant && sessionTenant !== campaignTenant) {
        // S5: clear only the mismatched/route scope; never destroy valid
        // tokens stored for other businesses.
        clearClientSession({ tenantId: campaignTenant, slug });
        return redirect();
      }
      if (slug && (sessionTenant || campaignTenant)) {
        setClientSession({ token: activeToken, tenantId: sessionTenant ?? campaignTenant, slug });
      } else if (renewed) {
        rotateClientSession({
          renewedToken: renewed,
          previousToken: token,
          tenantId: sessionTenant ?? campaignTenant,
          slug,
        });
      }
      return true;
    }
    if (res.status === 401 || res.status === 403) {
      // Rejected by the API: clear only this business's dead token.
      clearClientSession({ tenantId: knownTenant, slug });
      return redirect();
    }
    // 5xx/429/other: the API answered, but this is not proof the token is
    // invalid — keep the session (same as the unreachable case).
    return true;
  } catch {
    // Unreachable API: no proof the token is invalid — keep the session.
    return true;
  }
};
