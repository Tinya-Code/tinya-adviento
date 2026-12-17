import type { Campaign, CampaignConfig } from '../../domain/campaign.types';
import {
  CampaignNotFoundError,
  type CampaignApi,
  type PublicCampaignSummary,
} from '../../domain/contracts';
import { CAMPAIGNS, MOCK_SLUG } from './mock-campaigns';

/** Recursive partial patch used to build test/dev variants of the seed. */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[] ? T[K] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};

function mergeConfig<T>(base: T, patch: DeepPartial<T>): T {
  if (patch === undefined || patch === null) return base;
  if (typeof base !== 'object' || base === null || Array.isArray(base)) return patch as T;
  if (typeof patch !== 'object' || Array.isArray(patch)) return patch as T;

  const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
    if (value === undefined || value === null) {
      result[key] = value;
      continue;
    }
    result[key] = mergeConfig((base as Record<string, unknown>)[key], value);
  }
  return result as T;
}

/**
 * In-memory campaign source used while the API does not exist yet.
 *
 * Implements the same `CampaignApi` contract as the REST client and serves
 * every campaign in `json/campaigns/<slug>.json` (multiple businesses, each
 * with its own grid and days), keeping opened days in memory (no localStorage).
 * Constructor overrides patch only the default `aviento` campaign, which the
 * dev tests load.
 */
export class MockCampaignApi implements CampaignApi {
  private readonly openedDays = new Map<string, Set<number>>();
  private readonly campaigns: Record<string, Campaign>;

  constructor(overrides?: DeepPartial<CampaignConfig>) {
    const base = CAMPAIGNS[MOCK_SLUG];
    this.campaigns = {
      ...CAMPAIGNS,
      [MOCK_SLUG]: overrides ? { ...base, config: mergeConfig(base.config, overrides) } : base,
    };
  }

  async listLive(): Promise<PublicCampaignSummary[]> {
    return Object.values(this.campaigns)
      .filter((c) => c.status === 'live')
      .map((c) => ({
        slug: c.slug,
        nombre: c.config.negocio?.nombre || c.slug,
        logo: c.config.negocio?.logo || '🎄',
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  async getBySlug(slug: string): Promise<Campaign> {
    const campaign = this.campaigns[slug];
    if (!campaign) throw new CampaignNotFoundError(slug);
    return {
      ...campaign,
      openedDays: this.listOpened(campaign.id, campaign.openedDays),
    };
  }

  async openDay(campaignId: string, day: number): Promise<number[]> {
    const opened = this.openedDays.get(campaignId) ?? new Set<number>();
    opened.add(day);
    this.openedDays.set(campaignId, opened);
    return this.listOpened(campaignId);
  }

  private listOpened(campaignId: string, seeded: readonly number[] = []): number[] {
    return [...new Set([...seeded, ...(this.openedDays.get(campaignId) ?? [])])].sort((a, b) => a - b);
  }
}
