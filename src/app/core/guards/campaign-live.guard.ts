import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CampaignStore } from '../../core/state/campaign.store';

/**
 * Guard for the public campaign subtree (`/c/:slug/**`).
 *
 * The campaign context is loaded best-effort through `store.ensureLoaded()`
 * (the store swallows load failures). Then:
 * - campaign not found / failed to load → `true`; the public layout renders
 *   "Campaña no encontrada" for that case;
 * - loaded and `status !== 'live'` → redirect to `/cerrada` (a page outside
 *   this subtree, so there is no redirect loop);
 * - loaded and `status === 'live'` → `true`.
 *
 * `CampaignStore.campaign` is a public readonly signal, so `status` is read
 * through it — no store member was added or changed.
 */
export const campaignLiveGuard: CanActivateFn = async () => {
  const store = inject(CampaignStore);
  const router = inject(Router);

  // Best-effort: a failed load must not block the route; the public layout
  // renders "Campaña no encontrada" for that case instead.
  await store.ensureLoaded().catch(() => {});

  const campaign = store.campaign();
  if (!campaign) return true;

  return campaign.status === 'live'
    ? true
    : router.createUrlTree(['/cerrada']);
};
