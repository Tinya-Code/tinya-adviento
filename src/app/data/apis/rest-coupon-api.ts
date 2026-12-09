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
import { getIdTokenOrNull } from '../../core/auth/id-token';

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
 * Every request attaches `Authorization: Bearer <ID token>` and
 * `X-Firebase-AppCheck` when the corresponding helper returns a value.
 * POSTs send `Content-Type: application/json`. HTTP errors map to typed
 * domain errors. Never throws typed errors for missing credentials.
 */
@Injectable({ providedIn: 'root' })
export class RestCouponApi implements CouponApi {
  private readonly baseUrl = inject(API_URL);

  private async authHeaders(): Promise<HeadersInit> {
    const headers: HeadersInit = {};
    const idToken = await getIdTokenOrNull();
    if (idToken) headers['authorization'] = `Bearer ${idToken}`;
    const appCheck = await getAppCheckToken();
    if (appCheck) headers['x-firebase-appcheck'] = appCheck;
    return headers;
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
    if (!response.ok) await this.fail(response, '');
    const body = (await response.json()) as OpenDayResponse;
    if (!body.coupon) throw new Error(`Open day response missing coupon`);
    return body.coupon;
  }

  async getByCode(code: string): Promise<Coupon> {
    const response = await fetch(
      `${this.baseUrl}/coupons/${encodeURIComponent(code)}`,
      { headers: await this.authHeaders() },
    );
    if (!response.ok) await this.fail(response, code);
    return (await response.json()) as Coupon;
  }

  async listMine(campaignId: string): Promise<Coupon[]> {
    const response = await fetch(
      `${this.baseUrl}/public/campaigns/${encodeURIComponent(campaignId)}/coupons`,
      { headers: await this.authHeaders() },
    );
    if (!response.ok) await this.fail(response, '');
    return (await response.json()) as Coupon[];
  }

  async redeem(code: string): Promise<Coupon> {
    const response = await fetch(
      `${this.baseUrl}/coupons/${encodeURIComponent(code)}/redeem`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await this.authHeaders()),
        },
      },
    );
    if (!response.ok) await this.fail(response, code);
    return (await response.json()) as Coupon;
  }
}
