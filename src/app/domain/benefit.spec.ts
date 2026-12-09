import { describe, expect, it } from 'vitest';
import { benefitLabel } from './benefit';

describe('benefitLabel', () => {
  it('formats percent discounts', () => {
    expect(benefitLabel({ type: 'percent', value: 20 })).toBe('20% OFF');
  });

  it('formats fixed discounts in soles', () => {
    expect(benefitLabel({ type: 'fixed', value: 15 })).toBe('S/ 15 OFF');
  });

  it('formats nxm promos as "lleva paga"', () => {
    expect(benefitLabel({ type: 'nxm', buy: 2, pay: 1 })).toBe('2x1');
    expect(benefitLabel({ type: 'nxm', buy: 3, pay: 2 })).toBe('3x2');
  });

  it('formats free items', () => {
    expect(benefitLabel({ type: 'free' })).toBe('GRATIS');
  });

  it('rounds fractional values to at most 2 decimals', () => {
    expect(benefitLabel({ type: 'percent', value: 12.345 })).toBe('12.35% OFF');
    expect(benefitLabel({ type: 'fixed', value: 10.5 })).toBe('S/ 10.5 OFF');
  });
});
