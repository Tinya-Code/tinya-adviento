import { describe, expect, it } from 'vitest';
import { DaysLeftPipe } from './days-left.pipe';
import { CouponStatusPipe } from './coupon-status.pipe';

describe('daysLeftPipe', () => {
  const pipe = new DaysLeftPipe();
  const today = new Date(2026, 11, 8); // 8 de diciembre de 2026

  it('counts the remaining days', () => {
    expect(pipe.transform('2026-12-31', today)).toBe('quedan 23 días');
  });

  it('uses the singular for one day', () => {
    expect(pipe.transform('2026-12-09', today)).toBe('quedan 1 día');
  });

  it('says "vence hoy" on the deadline itself', () => {
    expect(pipe.transform('2026-12-08', today)).toBe('vence hoy');
  });

  it('says "vencido" after the deadline', () => {
    expect(pipe.transform('2026-12-07', today)).toBe('vencido');
  });

  it('accepts Date inputs and returns empty for invalid values', () => {
    expect(pipe.transform(new Date(2026, 11, 31), today)).toBe('quedan 23 días');
    expect(pipe.transform('', today)).toBe('');
    expect(pipe.transform(null, today)).toBe('');
  });
});

describe('couponStatusPipe', () => {
  const pipe = new CouponStatusPipe();
  const today = new Date(2026, 11, 8);

  it('says "Usado" once the coupon is redeemed', () => {
    expect(pipe.transform({ status: 'redeemed', validUntil: '2026-12-31' }, today)).toBe('Usado');
  });

  it('says "Vencido" when the API marks it expired', () => {
    expect(pipe.transform({ status: 'expired', validUntil: '2026-12-31' }, today)).toBe('Vencido');
  });

  it('says "Vencido" after validUntil even while issued', () => {
    expect(pipe.transform({ status: 'issued', validUntil: '2026-12-07' }, today)).toBe('Vencido');
  });

  it('says "Disponible" while it is valid', () => {
    expect(pipe.transform({ status: 'issued', validUntil: '2026-12-31' }, today)).toBe('Disponible');
    expect(pipe.transform({ status: 'issued' }, today)).toBe('Disponible');
  });

  it('returns an empty string for missing coupons', () => {
    expect(pipe.transform(null, today)).toBe('');
  });
});
