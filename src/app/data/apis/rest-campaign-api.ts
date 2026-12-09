import { inject, Injectable } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';
import type { Campaign, CampaignConfig, CampaignStatus } from '../../domain/campaign.types';
import { CampaignNotFoundError, type CampaignApi } from '../../domain/contracts';
import { getAppCheckToken } from '../../core/auth/app-check';
import { getIdTokenOrNull } from '../../core/auth/id-token';

interface CampaignResponse {
  id: string;
  slug: string;
  status?: string;
  config: CampaignConfig;
  openedDays?: number[];
}

interface OpenDayResponse {
  openedDays?: number[];
  coupon?: unknown;
}

/**
 * Production implementation of `CampaignApi` against the NestJS API
 * (PLANIFICACION-CUPONES §4 / Fase 4 S12):
 * - `GET  /public/campaigns/:slug`
 * - `POST /campaigns/:id/days/:n/open`
 *
 * Every request attaches `Authorization: Bearer <ID token>` and
 * `X-Firebase-AppCheck` when the corresponding helper returns a value.
 * POSTs send `Content-Type: application/json`.
 *
 * Selected in `app.config.ts` when `environment.useMocks` is false.
 */
@Injectable({ providedIn: 'root' })
export class RestCampaignApi implements CampaignApi {
  private readonly baseUrl = inject(API_URL);

  private async authHeaders(): Promise<HeadersInit> {
    const headers: HeadersInit = {};
    const idToken = await getIdTokenOrNull();
    if (idToken) headers['authorization'] = `Bearer ${idToken}`;
    const appCheck = await getAppCheckToken();
    if (appCheck) headers['x-firebase-appcheck'] = appCheck;
    return headers;
  }

  async getBySlug(slug: string): Promise<Campaign> {
    const response = await fetch(
      `${this.baseUrl}/public/campaigns/${encodeURIComponent(slug)}`,
      { headers: await this.authHeaders() },
    );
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
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await this.authHeaders()),
        },
      },
    );
    if (!response.ok) throw new Error(`Open day request failed: ${response.status}`);

    const body = (await response.json()) as OpenDayResponse;
    return body.openedDays ?? [];
  }
}
