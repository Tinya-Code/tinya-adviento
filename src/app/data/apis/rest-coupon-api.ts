import { inject, Injectable } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';
import type { Coupon } from '../../domain/contracts';
import {
  AlreadyRedeemedError,
  CouponExpiredError,
  CouponNotFoundError,
  ForbiddenError,
  InvalidCouponError,
  type CouponApi,
} from '../../domain/contracts';
import { getAppCheckToken } from '../../core/auth/app-check';
import {
  extractRenewedToken,
  resolveClientToken,
  resolveFallbackClientToken,
  rotateClientSession,
} from '../../core/auth/client-sessions';

interface OpenDayResponse {
  openedDays?: number[];
  coupon?: Coupon;
}

interface ErrorBody {
  message?: string;
  redeemedAt?: string;
  validUntil?: string;
}

/**
 * Production implementation of `CouponApi` against the NestJS API
 * (PLANIFICACION-CUPONES §4 / Fase 4 S12):
 * - `POST /campaigns/:id/days/:n/open`  (issue)
 * - `GET /coupons/:code`                (getByCode)
 * - `GET /public/campaigns/:id/coupons` (listMine)
 * - `POST /coupons/:code/redeem`        (redeem)
 *
 * Every request attaches `Authorization: Bearer <session token>` (the API
 * session issued by `POST /auth/login/phone`, stored as `session_token` in
 * sessionStorage) and `X-Firebase-AppCheck` when App Check is configured.
 * No Firebase identity: all four routes use `SessionAuthGuard` on the API.
 * POSTs send `Content-Type: application/json`. HTTP errors map to typed
 * domain errors. Never throws typed errors for missing credentials.
 */
@Injectable({ providedIn: 'root' })
export class RestCouponApi implements CouponApi {
  private readonly baseUrl = inject(API_URL);

  /**
   * Sesión del cliente (loginByPhone) como Bearer + App Check. Sin sesión
   * no se manda Authorization: la API responde 401 con su envelope propio.
   */
  private async buildSessionHeaders(scope?: {
    campaignId?: string;
  }): Promise<{ headers: HeadersInit; token: string | null }> {
    const headers: HeadersInit = {};
    const token = scope?.campaignId
      ? resolveClientToken({ campaignId: scope.campaignId })
      : resolveFallbackClientToken();
    if (token) headers['authorization'] = `Bearer ${token}`;
    const appCheck = await getAppCheckToken();
    if (appCheck) headers['x-firebase-appcheck'] = appCheck;
    return { headers, token };
  }

  private async fail(response: Response, code: string): Promise<never> {
    let body: ErrorBody | null = null;
    try {
      body = (await response.json()) as ErrorBody;
    } catch {
      // best-effort parse
    }
    const status = response.status;
    if (status === 404) throw new CouponNotFoundError(code);
    if (status === 409)
      throw new AlreadyRedeemedError(code, body?.redeemedAt ?? '');
    if (status === 410)
      throw new CouponExpiredError(code, body?.validUntil ?? '');
    if (status === 400) throw new InvalidCouponError(code);
    if (status === 401 || status === 403) throw new ForbiddenError(status);
    throw new Error(`Coupon request failed: ${status}`);
  }

  async issue(campaignId: string, day: number): Promise<Coupon> {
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
    if (!response.ok) await this.fail(response, '');
    const body = (await response.json()) as OpenDayResponse;
    const renewedToken = extractRenewedToken(response, body);
    if (renewedToken) {
      rotateClientSession({ renewedToken, previousToken, campaignId });
    }
    if (!body.coupon) throw new Error(`Open day response missing coupon`);
    return body.coupon;
  }

  async getByCode(code: string): Promise<Coupon> {
    const { headers, token: previousToken } = await this.buildSessionHeaders();
    const response = await fetch(
      `${this.baseUrl}/coupons/${encodeURIComponent(code)}`,
      { headers },
    );
    if (!response.ok) await this.fail(response, code);
    const body = (await response.json()) as Coupon;
    const renewedToken = extractRenewedToken(response, body);
    if (renewedToken) {
      rotateClientSession({ renewedToken, previousToken, campaignId: body?.campaignId });
    }
    return body;
  }

  async listMine(campaignId: string): Promise<Coupon[]> {
    const { headers, token: previousToken } = await this.buildSessionHeaders({ campaignId });
    const response = await fetch(
      `${this.baseUrl}/public/campaigns/${encodeURIComponent(campaignId)}/coupons`,
      { headers },
    );
    if (!response.ok) await this.fail(response, '');
    const body = (await response.json()) as Coupon[];
    const renewedToken = extractRenewedToken(response, body);
    if (renewedToken) {
      rotateClientSession({ renewedToken, previousToken, campaignId });
    }
    return body;
  }

  async redeem(code: string): Promise<Coupon> {
    const { headers, token: previousToken } = await this.buildSessionHeaders();
    const response = await fetch(
      `${this.baseUrl}/coupons/${encodeURIComponent(code)}/redeem`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...headers,
        },
      },
    );
    if (!response.ok) await this.fail(response, code);
    const body = (await response.json()) as Coupon;
    const renewedToken = extractRenewedToken(response, body);
    if (renewedToken) {
      rotateClientSession({ renewedToken, previousToken, campaignId: body?.campaignId });
    }
    return body;
  }
}
