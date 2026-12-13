import { describe, expect, it } from 'vitest';
import {
  AlreadyRedeemedError,
  CouponNotFoundError,
  CouponExpiredError,
  InvalidCouponError,
  type Coupon,
} from '../../domain/contracts';
import type { CampaignConfig } from '../../domain/campaign.types';
import { campaignEndISO } from '../../domain/campaign-rules';
import { MockCouponApi } from './mock-coupon-api';
import { AVIENTO_CONFIG } from './mock-campaigns';

const CAMPAIGN_ID = 'mock-campaign';

function configConCalendarioPasado(): CampaignConfig {
  return {
    ...AVIENTO_CONFIG,
    calendario: { ...AVIENTO_CONFIG.calendario, totalDias: 1, fechaInicio: '2020-01-01' },
  };
}

function configConVenceEnDia(): CampaignConfig {
  return {
    ...AVIENTO_CONFIG,
    dias: { ...AVIENTO_CONFIG.dias, 1: { ...AVIENTO_CONFIG.dias[1], vence: '2026-12-31' } },
  };
}

function configConFechaInvalida(): CampaignConfig {
  return {
    ...AVIENTO_CONFIG,
    calendario: { ...AVIENTO_CONFIG.calendario, fechaInicio: 'no-una-fecha' },
  };
}

describe('MockCouponApi.issue', () => {
  it('emite el mismo código para el mismo día (idempotente)', async () => {
    const api = new MockCouponApi();
    const a = await api.issue(CAMPAIGN_ID, 1);
    const b = await api.issue(CAMPAIGN_ID, 1);
    expect(a).toBe(b);
    expect(a.code).toMatch(/^EN-01-[A-Z0-9]{4}-[A-Z0-9]{5}$/);
    expect(a.status).toBe('issued');
    expect(a.validFrom).toBe('2026-12-13');
  });

  it('usa el prefijo del negocio sanitizado y día con dos dígitos', async () => {
    const api = new MockCouponApi({
      ...AVIENTO_CONFIG,
      negocio: { ...AVIENTO_CONFIG.negocio, prefijo: 'en-' },
    });
    const cupón = await api.issue(CAMPAIGN_ID, 4);
    expect(cupón.code).toMatch(/^EN-04-/);
  });

  it('rechaza un día fuera de rango', async () => {
    const api = new MockCouponApi();
    await expect(api.issue(CAMPAIGN_ID, 0)).rejects.toThrow(InvalidCouponError);
    await expect(api.issue(CAMPAIGN_ID, 999)).rejects.toThrow(InvalidCouponError);
  });

  it('rechaza un día que no es cupón', async () => {
    const api = new MockCouponApi();
    // El día 2 de la semilla es tipo 'mensaje'.
    await expect(api.issue(CAMPAIGN_ID, 2)).rejects.toThrow(InvalidCouponError);
  });

  it('guarda validFrom como YYYY-MM-DD del día del calendario', async () => {
    const api = new MockCouponApi();
    const cupón = await api.issue(CAMPAIGN_ID, 7);
    expect(cupón.validFrom).toBe('2026-12-19');
  });

  it('toma validUntil del contenido del día, fallback al último día de la campaña', async () => {
    const api = new MockCouponApi();
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    // EJEMPLOS[0] (día 1) no trae vence → cae en campaignEndISO(calendario) = '2026-12-24'.
    expect(cupón.validUntil).toBe(campaignEndISO(AVIENTO_CONFIG.calendario));
    expect(cupón.validUntil).toBe('2026-12-24');
    // Ese vencimiento todavía permite canjear.
    const devuelto = await api.redeem(cupón.code);
    expect(devuelto.status).toBe('redeemed');
  });

  it('usa validUntil del contenido del día por encima del fallback de la campaña', async () => {
    const api = new MockCouponApi(configConVenceEnDia());
    // El fallback del calendario es '2026-12-24' pero el día 1 trae vence '2026-12-31' → gana el día.
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    expect(cupón.validUntil).toBe('2026-12-31');
  });

  it('un vencimiento de fallback no parseable no bloquea el canje', async () => {
    const api = new MockCouponApi(configConFechaInvalida());
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    const devuelto = await api.redeem(cupón.code);
    expect(devuelto.status).toBe('redeemed');
  });

  it('llena beneficio con benefitLabel(discount) y fallback a contenido.beneficio', async () => {
    const api = new MockCouponApi();
    const porciento = await api.issue(CAMPAIGN_ID, 1); // percent 20 → '20% OFF'
    expect(porciento.beneficio).toBe('20% OFF');
    const gratis = await api.issue(CAMPAIGN_ID, 4); // free → 'GRATIS'
    expect(gratis.beneficio).toBe('GRATIS');
  });

  it('incluye condiciones del contenido', async () => {
    const api = new MockCouponApi();
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    expect(cupón.condiciones).toBe('No acumulable con otras promociones.');
  });
});

describe('MockCouponApi.redeem', () => {
  it('pasa el cupón a redeemed con redeemedAt', async () => {
    const api = new MockCouponApi();
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    const devuelto = await api.redeem(cupón.code);
    expect(devuelto.status).toBe('redeemed');
    expect(devuelto.redeemedAt).toMatch(/\d{4}-\d{2}-\d{2}T/);
    // El mapa se actualizó: obtener de nuevo devuelve el mismo estado.
    const otra = await api.getByCode(cupón.code);
    expect(otra.status).toBe('redeemed');
    expect(otra.redeemedAt).toBe(devuelto.redeemedAt);
  });

  it('el segundo canje del mismo código lanza AlreadyRedeemedError', async () => {
    const api = new MockCouponApi();
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    await api.redeem(cupón.code);
    await expect(api.redeem(cupón.code)).rejects.toThrow(AlreadyRedeemedError);
  });

  it('AlreadyRedeemedError lleva el código y la fecha del primer canje', async () => {
    const api = new MockCouponApi();
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    const primero = await api.redeem(cupón.code);
    try {
      await api.redeem(cupón.code);
    } catch (e) {
      expect(e).toBeInstanceOf(AlreadyRedeemedError);
      expect((e as AlreadyRedeemedError).code).toBe(cupón.code);
      expect((e as AlreadyRedeemedError).redeemedAt).toBe(primero.redeemedAt);
    }
  });

  it('código desconocido lanza CouponNotFoundError', async () => {
    const api = new MockCouponApi();
    await expect(api.redeem('CP-99-ZZZZ-ZZZZZ')).rejects.toThrow(CouponNotFoundError);
    await expect(api.getByCode('NO-EXISTE')).rejects.toThrow(CouponNotFoundError);
  });

  it('getByCode recorta y pasa a mayúsculas', async () => {
    const api = new MockCouponApi();
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    const devuelto = await api.getByCode(`  ${cupón.code.toLowerCase()}  `);
    expect(devuelto.code).toBe(cupón.code);
  });

  it('un cupón con el fallback del último día en el pasado lanza CouponExpiredError', async () => {
    const api = new MockCouponApi(configConCalendarioPasado());
    const cupón = await api.issue(CAMPAIGN_ID, 1);
    expect(cupón.validUntil).toBe('2020-01-01');
    await expect(api.redeem(cupón.code)).rejects.toThrow(CouponExpiredError);
  });
});

describe('MockCouponApi.listMine', () => {
  it('devuelve los cupones de la campaña ordenados por día', async () => {
    const api = new MockCouponApi();
    await api.issue(CAMPAIGN_ID, 7);
    await api.issue(CAMPAIGN_ID, 1);
    await api.issue(CAMPAIGN_ID, 4);
    const lista = await api.listMine(CAMPAIGN_ID);
    expect(lista.map((c) => c.day)).toEqual([1, 4, 7]);
    for (const c of lista) expect(c.campaignId).toBe(CAMPAIGN_ID);
  });

  it('una campaña sin cupones devuelve lista vacía', async () => {
    const api = new MockCouponApi();
    expect(await api.listMine('otra-campaña')).toEqual([]);
  });

  it('serves the coupons persisted in json/coupons.json', async () => {
    const api = new MockCouponApi();
    const lista = await api.listMine('campaign-estacion-cafe');
    expect(lista.map((c) => c.code)).toEqual(['CE-01-DEMO-ALFA1', 'CE-03-DEMO-BETA2', 'CE-05-DEMO-GAMA3']);
    expect(lista[0].status).toBe('issued');
    expect(lista[2].status).toBe('redeemed');
  });
});
