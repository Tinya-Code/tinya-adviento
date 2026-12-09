import type { Campaign } from './campaign.types';

/** The campaign slug does not exist (or is not published). */
export class CampaignNotFoundError extends Error {
  constructor(slug: string) {
    super(`Campaign not found: ${slug}`);
    this.name = 'CampaignNotFoundError';
  }
}

/**
 * Public campaign contract. `MockCampaignApi` (development) and
 * `RestCampaignApi` (production) implement exactly this interface, so the
 * public components never know which one they are talking to.
 */
export interface CampaignApi {
  getBySlug(slug: string): Promise<Campaign>;

  /**
   * Records that the client opened a day. Idempotent: calling it twice for
   * the same day returns the same list. Mirrors
   * `POST /campaigns/:id/days/:n/open` (PLANIFICACION-CUPONES §4).
   */
  openDay(campaignId: string, day: number): Promise<number[]>;
}
