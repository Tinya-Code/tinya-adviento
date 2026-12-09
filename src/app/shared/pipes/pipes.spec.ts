import { describe, expect, it } from 'vitest';
import { BenefitLabelPipe } from './benefit-label.pipe';
import { DaysLeftPipe } from './days-left.pipe';
import { CouponStatusPipe } from './coupon-status.pipe';
import { SafeUrlPipe } from './safe-url.pipe';

describe('benefitLabelPipe', () => {
  const pipe = new BenefitLabelPipe();

  it('delegates to the domain label', () => {
    expect(pipe.transform({ type: 'percent', value: 20 })).toBe('20% OFF');
    expect(pipe.transform({ type: 'free' })).toBe('GRATIS');
  });

  it('returns an empty string for missing discounts', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});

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

describe('safeUrlPipe', () => {
  const pipe = new SafeUrlPipe();

  it('keeps http and https URLs', () => {
    expect(pipe.transform('https://example.com/foto')).toBe('https://example.com/foto');
  });

  it('drops unsafe or invalid values', () => {
    expect(pipe.transform('javascript:alert(1)')).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});
