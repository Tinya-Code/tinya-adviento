import { describe, expect, it } from 'vitest';
import usersJson from './json/auth/users.json';
import avientoJson from './json/campaigns/aviento.json';
import cafeJson from './json/campaigns/estacion-cafe.json';
import couponsJson from './json/coupons.json';
import { MOCK_AUTH_USERS } from './mock-auth.seed';

/**
 * `src/app/data/mocks/json/` holds one REST-shaped file per resource — the
 * exact response bodies the future NestJS API will serve (S4).
 */
describe('mocks/json (one REST-shaped file per resource)', () => {
  it('campaigns live in one file per slug', () => {
    expect(avientoJson.slug).toBe('aviento');
    expect(cafeJson.slug).toBe('estacion-cafe');
    expect(avientoJson.config.negocio.nombre).not.toBe(cafeJson.config.negocio.nombre);
    expect(avientoJson.config).toHaveProperty('dias');
    expect(cafeJson.config).toHaveProperty('diseno');
  });

  it('coupons are a REST collection body', () => {
    expect(Array.isArray(couponsJson)).toBe(true);
    expect(couponsJson[0]).toMatchObject({
      campaignId: 'campaign-estacion-cafe',
      status: 'issued',
    });
  });

  it('auth users are served from their JSON resource', () => {
    expect(MOCK_AUTH_USERS).toEqual(usersJson);
    expect(MOCK_AUTH_USERS.map((u) => u.role)).toEqual([
      'usuario',
      'admin',
      'superadmin',
      'usuario',
    ]);
  });
});
