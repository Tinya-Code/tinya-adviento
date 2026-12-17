import { inject, Injectable } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';
import type { Campaign, CampaignConfig, CampaignStatus } from '../../domain/campaign.types';
import {
  CampaignNotFoundError,
  type CampaignApi,
  type PublicCampaignSummary,
} from '../../domain/contracts';
import { getAppCheckToken } from '../../core/auth/app-check';
import {
  extractRenewedToken,
  rememberCampaignTenant,
  resolveClientToken,
  rotateClientSession,
} from '../../core/auth/client-sessions';

interface CampaignResponse {
  id: string;
  slug: string;
  status?: string;
  /** adviento-config-cleanup S8: tenant binding for the guard comparison. */
  tenantId?: string;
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
 * - `GET  /public/campaigns/:slug` — public: app-check only, no identity.
 * - `POST /campaigns/:id/days/:n/open` — Bearer with the API session token
 *   issued by `POST /auth/login/phone` (`session_token` in sessionStorage).
 *
 * Neither request may trigger Google/anonymous Firebase auth: the front has
 * no Firebase identity for clients (signUp is disabled) and the API
 * authenticates clients with its own sessions.
 * POSTs send `Content-Type: application/json`.
 *
 * Selected in `app.config.ts` when `environment.useMocks` is false.
 */
@Injectable({ providedIn: 'root' })
export class RestCampaignApi implements CampaignApi {
  private readonly baseUrl = inject(API_URL);

  /**
   * Sesión del cliente (loginByPhone) como Bearer + App Check. Sin sesión
   * no se manda Authorization: la API responde 401 con su envelope propio,
   * y en la ruta pública (S11b) degrada a anónimo sin bloquear.
   */
  private async buildSessionHeaders(scope?: {
    slug?: string;
    campaignId?: string;
  }): Promise<{ headers: HeadersInit; token: string | null }> {
    const headers: HeadersInit = {};
    const token = resolveClientToken(scope);
    if (token) headers['authorization'] = `Bearer ${token}`;
    const appCheck = await getAppCheckToken();
    if (appCheck) headers['x-firebase-appcheck'] = appCheck;
    return { headers, token };
  }

  async getBySlug(slug: string): Promise<Campaign> {
    const { headers, token: previousToken } = await this.buildSessionHeaders({ slug });
    const response = await fetch(
      `${this.baseUrl}/public/campaigns/${encodeURIComponent(slug)}`,
      // S11b: optional session — with a token the API resolves the caller and
      // returns that client's openedDays; without one it stays 200 anonymous.
      { headers },
    );
    if (response.status === 404) throw new CampaignNotFoundError(slug);
    if (!response.ok) throw new Error(`Campaign request failed: ${response.status}`);

    const body = (await response.json()) as CampaignResponse;
    rememberCampaignTenant({ slug: body.slug, campaignId: body.id, tenantId: body.tenantId });
    const renewedToken = extractRenewedToken(response, body);
    if (renewedToken) {
      rotateClientSession({
        renewedToken,
        previousToken,
        tenantId: body.tenantId,
        campaignId: body.id,
        slug: body.slug,
      });
    }
    return {
      id: body.id,
      slug: body.slug,
      status: (body.status ?? 'live') as CampaignStatus,
      tenantId: body.tenantId,
      config: body.config,
      openedDays: body.openedDays ?? [],
    };
  }

  async listLive(): Promise<PublicCampaignSummary[]> {
    const appCheck = await getAppCheckToken();
    const headers: HeadersInit = appCheck ? { 'x-firebase-appcheck': appCheck } : {};
    const response = await fetch(`${this.baseUrl}/public/campaigns`, { headers });
    if (!response.ok) throw new Error(`Campaigns directory request failed: ${response.status}`);
    return (await response.json()) as PublicCampaignSummary[];
  }

  async openDay(campaignId: string, day: number): Promise<number[]> {
    const { headers, token: previousToken } = await this.buildSessionHeaders({ campaignId });
    const response = await fetch(
      `${this.baseUrl}/campaigns/${encodeURIComponent(campaignId)}/days/${day}/open`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...headers,
        },
      },
    );
    if (!response.ok) throw new Error(`Open day request failed: ${response.status}`);

    const body = (await response.json()) as OpenDayResponse;
    const renewedToken = extractRenewedToken(response, body);
    if (renewedToken) {
      rotateClientSession({
        renewedToken,
        previousToken,
        campaignId,
      });
    }
    return body.openedDays ?? [];
  }
}
