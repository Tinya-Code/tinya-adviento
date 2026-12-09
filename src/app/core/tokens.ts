import { InjectionToken } from '@angular/core';
import type { CampaignApi, CashierAuthApi, CouponApi } from '../domain/contracts';

/**
 * Single source of public campaign data. `app.config.ts` decides between the
 * mock (Fase 1–3) and the REST client (Fase 4) via `environment.useMocks`.
 */
export const CAMPAIGN_API = new InjectionToken<CampaignApi>('CAMPAIGN_API');

/** Coupon issue/lookup/redemption (Fase 3 mock → Fase 4 REST). */
export const COUPON_API = new InjectionToken<CouponApi>('COUPON_API');

/** Cashier PIN check (Fase 3 mock → Fase 4 API-backed session). */
export const CASHIER_AUTH = new InjectionToken<CashierAuthApi>('CASHIER_AUTH');
