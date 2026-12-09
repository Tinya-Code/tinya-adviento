import type { Campaign, CampaignConfig } from '../../domain/campaign.types';
import { CampaignNotFoundError, type CampaignApi } from '../../domain/contracts';
import { CAMPAIGN_SEED, MOCK_SLUG } from './mock-campaign.seed';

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
 * It implements the same `CampaignApi` contract as the REST client, keeps the
 * opened days in memory (no localStorage) and serves a single campaign
 * (`/c/aviento`).
 */
export class MockCampaignApi implements CampaignApi {
  private readonly openedDays = new Map<string, Set<number>>();
  private readonly config: CampaignConfig;

  constructor(overrides?: DeepPartial<CampaignConfig>) {
    this.config = overrides ? mergeConfig(CAMPAIGN_SEED, overrides) : CAMPAIGN_SEED;
  }

  async getBySlug(slug: string): Promise<Campaign> {
    if (slug !== MOCK_SLUG) throw new CampaignNotFoundError(slug);
    return {
      id: 'mock-campaign',
      slug,
      status: 'live',
      config: this.config,
      openedDays: this.listOpened('mock-campaign'),
    };
  }

  async openDay(campaignId: string, day: number): Promise<number[]> {
    const opened = this.openedDays.get(campaignId) ?? new Set<number>();
    opened.add(day);
    this.openedDays.set(campaignId, opened);
    return this.listOpened(campaignId);
  }

  private listOpened(campaignId: string): number[] {
    return [...(this.openedDays.get(campaignId) ?? [])].sort((a, b) => a - b);
  }
}
