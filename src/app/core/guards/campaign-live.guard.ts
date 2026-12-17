import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CampaignStore } from '../../core/state/campaign.store';

/**
 * Guard for the public campaign subtree (`/c/:slug/**`).
 *
 * The campaign context is loaded best-effort through `store.ensureLoaded(slug)`
 * with the slug read from the route (multi-tenant-links S2: never from
 * `environment`; the store swallows load failures). Then:
 * - campaign not found / failed to load → `true`; the public layout renders
 *   "Campaña no encontrada" for that case;
 * - loaded and `status !== 'live'` → redirect to `/` (landing);
 * - loaded and `status === 'live'` → `true`.
 *
 * `CampaignStore.campaign` is a public readonly signal, so `status` is read
 * through it — no store member was added or changed.
 */
export const campaignLiveGuard: CanActivateFn = async (route) => {
  const store = inject(CampaignStore);
  const router = inject(Router);

  // multi-tenant-links S2: the tenant comes from the route (this guard runs
  // on the `''` child of `c/:slug`), never from `environment`.
  const slug =
    route.paramMap.get('slug') ?? route.parent?.paramMap.get('slug');

  // Best-effort: a failed load must not block the route; the public layout
  // renders "Campaña no encontrada" for that case instead. When entering
  // straight from client login (`showIntro: true`), force a reload so the new
  // user's `openedDays` are fetched immediately.
  const navState = router.currentNavigation?.()?.extras?.state as
    | { showIntro?: boolean }
    | undefined;
  const forceReload = Boolean(navState?.showIntro) && typeof store.load === 'function';
  if (slug) {
    await (forceReload ? store.load(slug) : store.ensureLoaded(slug)).catch(() => {});
  }

  const campaign = store.campaign();
  if (!campaign) return true;

  return campaign.status === 'live'
    ? true
    : router.createUrlTree(['/']);
};
