import { inject, Injectable } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';
import type { Campaign, CampaignConfig, CampaignStatus } from '../../domain/campaign.types';
import { CampaignNotFoundError, type CampaignApi } from '../../domain/contracts';

interface CampaignResponse {
  id: string;
  slug: string;
  status?: string;
  config: CampaignConfig;
  openedDays?: number[];
}

interface OpenDayResponse {
  openedDays?: number[];
}

/**
 * Production implementation of `CampaignApi` against the NestJS API
 * (PLANIFICACION-CUPONES §4):
 * - `GET  /campaigns/:slug`
 * - `POST /campaigns/:id/days/:n/open`
 *
 * Selected in `app.config.ts` when `environment.useMocks` is false.
 */
@Injectable()
export class RestCampaignApi implements CampaignApi {
  private readonly baseUrl = inject(API_URL);

  async getBySlug(slug: string): Promise<Campaign> {
    const response = await fetch(`${this.baseUrl}/campaigns/${encodeURIComponent(slug)}`);
    if (response.status === 404) throw new CampaignNotFoundError(slug);
    if (!response.ok) throw new Error(`Campaign request failed: ${response.status}`);

    const body = (await response.json()) as CampaignResponse;
    return {
      id: body.id,
      slug: body.slug,
      status: (body.status ?? 'live') as CampaignStatus,
      config: body.config,
      openedDays: body.openedDays ?? [],
    };
  }

  async openDay(campaignId: string, day: number): Promise<number[]> {
    const response = await fetch(
      `${this.baseUrl}/campaigns/${encodeURIComponent(campaignId)}/days/${day}/open`,
      { method: 'POST' },
    );
    if (!response.ok) throw new Error(`Open day request failed: ${response.status}`);

    const body = (await response.json()) as OpenDayResponse;
    return body.openedDays ?? [];
  }
}
