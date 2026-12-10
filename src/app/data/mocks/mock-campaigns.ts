import type { Campaign, CampaignConfig } from '../../domain/campaign.types';
import avientoJson from './json/campaigns/aviento.json';
import estacionCafeJson from './json/campaigns/estacion-cafe.json';

/**
 * Campaign resources from `json/campaigns/<slug>.json` — the exact bodies of
 * `GET /api/v1/campaigns/:slug` (see `json/README.md`). JSON modules widen
 * string literals, so each file is cast once, at this boundary, to the
 * domain DTO; `mocks-json.spec.ts` pins the served content.
 */
export const CAMPAIGNS: Record<string, Campaign> = {
  aviento: avientoJson as unknown as Campaign,
  'estacion-cafe': estacionCafeJson as unknown as Campaign,
};

/** The slug the mock serves by default. Dev URL: `/c/aviento`. */
export const MOCK_SLUG = 'aviento';

/** Config of the default campaign — the mock's development seed. */
export const AVIENTO_CONFIG: CampaignConfig = CAMPAIGNS[MOCK_SLUG].config;
