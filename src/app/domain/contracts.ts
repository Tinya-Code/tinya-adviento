import type { Campaign } from './campaign.types';

/** The campaign slug does not exist (or is not published). */
export class CampaignNotFoundError extends Error {
  constructor(slug: string) {
    super(`Campaign not found: ${slug}`);
    this.name = 'CampaignNotFoundError';
  }
}

/* --------------------------------------------------------------------------
 * Coupons (Fase 3 — MockCouponApi, Fase 4 — RestCouponApi)
 * ------------------------------------------------------------------------ */

export type CouponStatus = 'issued' | 'redeemed' | 'expired';

/**
 * Server-issued coupon (PLANIFICACION-CUPONES §3 `coupons/{code}`).
 * Dates are plain ISO strings; the server is the source of truth for
 * validity — the browser never signs codes (PLAN-FASES L7).
 */
export interface Coupon {
  /** e.g. `CP-08-K3F9-7QX2M`. */
  code: string;
  campaignId: string;
  businessName?: string;
  campaignSlug?: string;
  day: number;
  status: CouponStatus;
  /** ISO date `YYYY-MM-DD` (the coupon's day). */
  validFrom: string;
  /** ISO date `YYYY-MM-DD`; omitted when the campaign sets no limit. */
  validUntil?: string;
  titulo: string;
  /** Snapshot of the display label at issue time. */
  beneficio: string;
  condiciones?: string;
  /** ISO datetime, present once redeemed. */
  redeemedAt?: string;
}

/** The code does not exist (or belongs to another campaign). */
export class CouponNotFoundError extends Error {
  constructor(readonly code: string) {
    super(`Coupon not found: ${code}`);
    this.name = 'CouponNotFoundError';
  }
}

/** The coupon was already redeemed (PLANIFICACION §4: only one cashier wins). */
export class AlreadyRedeemedError extends Error {
  constructor(readonly code: string, readonly redeemedAt: string) {
    super(`Coupon already redeemed: ${code} at ${redeemedAt}`);
    this.name = 'AlreadyRedeemedError';
  }
}

/** `now > validUntil` — the server rejects the redemption. */
export class CouponExpiredError extends Error {
  constructor(readonly code: string, readonly validUntil: string) {
    super(`Coupon expired: ${code} until ${validUntil}`);
    this.name = 'CouponExpiredError';
  }
}

/** Malformed code, or the day is not an available coupon day. */
export class InvalidCouponError extends Error {
  constructor(readonly code: string) {
    super(`Invalid coupon: ${code}`);
    this.name = 'InvalidCouponError';
  }
}

/**
 * The API rejected the request for lack of token or role (HTTP 401/403).
 * The server is the authority: the browser only surfaces the rejection
 * (PLAN-FASES §Fase 4: "sin rol/token la API rechaza").
 */
export class ForbiddenError extends Error {
  constructor(readonly status: number) {
    super(`API rejected the request: HTTP ${status}`);
    this.name = 'ForbiddenError';
  }
}

/**
 * Coupon source. `MockCouponApi` (development) and `RestCouponApi`
 * (production, Fase 4) implement exactly this interface.
 */
export interface CouponApi {
  /**
   * Returns the coupon for a campaign day, creating it on first call.
   * Idempotent: the same campaign + day always yields the same code
   * (PLANIFICACION §4: `POST /campaigns/:id/days/:n/open`).
   * Throws `InvalidCouponError` when the day is out of range or is not a
   * coupon day.
   */
  issue(campaignId: string, day: number): Promise<Coupon>;

  /** Looks a code up (cashier validation). Throws `CouponNotFoundError`. */
  getByCode(code: string): Promise<Coupon>;

  /** Coupons issued to this client for the campaign (wallet). */
  listMine(campaignId: string): Promise<Coupon[]>;

  /**
   * Marks the coupon redeemed. Throws `CouponNotFoundError`,
   * `AlreadyRedeemedError` or `CouponExpiredError`; returns the redeemed
   * coupon on success (PLANIFICACION §4: transactional server-side).
   */
  redeem(code: string): Promise<Coupon>;
}

export interface PublicCampaignSummary {
  slug: string;
  nombre: string;
  logo: string;
}

/**
 * Public campaign contract. `MockCampaignApi` (development) and
 * `RestCampaignApi` (production) implement exactly this interface, so the
 * public components never know which one they are talking to.
 */
export interface CampaignApi {
  getBySlug(slug: string): Promise<Campaign>;

  /** Public directory of `status === 'live'` businesses (`/` landing, S3). */
  listLive?(): Promise<PublicCampaignSummary[]>;

  /**
   * Records that the client opened a day. Idempotent: calling it twice for
   * the same day returns the same list. Mirrors
   * `POST /campaigns/:id/days/:n/open` (PLANIFICACION-CUPONES §4).
   */
  openDay(campaignId: string, day: number): Promise<number[]>;
}
