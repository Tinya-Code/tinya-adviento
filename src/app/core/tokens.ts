import { InjectionToken } from '@angular/core';
import type { CampaignApi } from '../domain/contracts';

/**
 * Single source of public campaign data. `app.config.ts` decides between the
 * mock (Fase 1–3) and the REST client (Fase 4) via `environment.useMocks`.
 *
 * `COUPON_API` lands in Fase 3 together with the coupon contract.
 */
export const CAMPAIGN_API = new InjectionToken<CampaignApi>('CAMPAIGN_API');
