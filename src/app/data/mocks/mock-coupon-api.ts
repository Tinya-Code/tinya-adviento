/**
 * In-memory coupon API used while the REST client does not exist yet (Fase 3).
 *
 * Implements the same `CouponApi` contract as `RestCouponApi`. Codes carry a
 * random suffix stored in memory — there is no local signature, no `secret`
 * and no `firma` (PLAN-FASES L7). No localStorage.
 */

import type { CampaignConfig } from '../../domain/campaign.types';
import {
  AlreadyRedeemedError,
  CouponNotFoundError,
  type Coupon,
  type CouponApi,
  CouponExpiredError,
  InvalidCouponError,
} from '../../domain/contracts';
import { campaignEndISO, contentOf } from '../../domain/campaign-rules';
import { benefitLabel } from '../../domain/benefit';
import { dayDate, parseIsoDate, todayInLima } from '../../domain/dates';
import { AVIENTO_CONFIG } from './mock-campaigns';
import couponsSeed from './json/coupons.json';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomChars(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function sanitizePrefix(prefijo: string): string {
  const clean = (prefijo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean || 'CP';
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export class MockCouponApi implements CouponApi {
  private readonly clientId = randomChars(4);
  /** Código → cupón (lookup por código en caja y validación). */
  private readonly coupons = new Map<string, Coupon>();
  /** `${campaignId}:${día}` → código (idempotencia de emisión). */
  private readonly issued = new Map<string, string>();
  private readonly config: CampaignConfig;

  constructor(config: CampaignConfig = AVIENTO_CONFIG) {
    this.config = config;
    // Coupons already persisted in `json/coupons.json` (`GET /coupons`).
    for (const cupon of couponsSeed as unknown as Coupon[]) {
      this.coupons.set(cupon.code, cupon);
      this.issued.set(`${cupon.campaignId}:${cupon.day}`, cupon.code);
    }
  }

  async issue(campaignId: string, day: number): Promise<Coupon> {
    const key = `${campaignId}:${day}`;
    const previo = this.issued.get(key);
    if (previo) {
      const cupón = this.coupons.get(previo);
      if (cupón) return cupón;
    }

    const totalDias = this.config.calendario.totalDias;
    if (day < 1 || day > totalDias) throw new InvalidCouponError(String(day));
    const contenido = contentOf(this.config, day);
    if (contenido.tipo !== 'cupon') throw new InvalidCouponError(String(day));

    const prefix = sanitizePrefix(this.config.negocio.prefijo);
    const code = `${prefix}-${String(day).padStart(2, '0')}-${this.clientId}-${randomChars(5)}`;

    const validUntil = contenido.vence ?? campaignEndISO(this.config.calendario);
    const cupón: Coupon = {
      code,
      campaignId,
      day,
      status: 'issued',
      validFrom: toIsoDate(dayDate(this.config.calendario.fechaInicio, day)),
      titulo: contenido.titulo ?? '',
      beneficio: benefitLabel(contenido.discount) || contenido.beneficio || '',
      ...(validUntil ? { validUntil } : {}),
      ...(contenido.condiciones ? { condiciones: contenido.condiciones } : {}),
    };
    this.issued.set(key, code);
    this.coupons.set(code, cupón);
    return cupón;
  }

  async getByCode(code: string): Promise<Coupon> {
    const key = code.trim().toUpperCase();
    const cupón = this.coupons.get(key);
    if (!cupón) throw new CouponNotFoundError(key);
    return cupón;
  }

  async redeem(code: string): Promise<Coupon> {
    const key = code.trim().toUpperCase();
    const cupón = this.coupons.get(key);
    if (!cupón) throw new CouponNotFoundError(key);
    if (cupón.status === 'redeemed') {
      throw new AlreadyRedeemedError(key, cupón.redeemedAt!);
    }
    if (cupón.validUntil && todayInLima() > parseIsoDate(cupón.validUntil)) {
      throw new CouponExpiredError(key, cupón.validUntil);
    }
    const redeemed: Coupon = { ...cupón, status: 'redeemed', redeemedAt: new Date().toISOString() };
    this.coupons.set(key, redeemed);
    return redeemed;
  }

  async listMine(campaignId: string): Promise<Coupon[]> {
    return [...this.coupons.values()]
      .filter((c) => c.campaignId === campaignId)
      .sort((a, b) => a.day - b.day);
  }
}
