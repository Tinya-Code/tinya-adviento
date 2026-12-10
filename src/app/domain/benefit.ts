/**
 * Display label for a structured discount (PLANIFICACION-CUPONES §3:
 * "label se autogenera desde discount para que el texto nunca contradiga
 * el cálculo").
 *
 * Pure function: callers invoke it directly (e.g. `mock-coupon-api.ts`
 * derives `beneficio` from it), so no template can contradict the math.
 */
import type { Discount } from './campaign.types';

function num(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function benefitLabel(discount: Discount | null | undefined): string {
  if (!discount) return '';
  switch (discount.type) {
    case 'percent':
      return `${num(discount.value)}% OFF`;
    case 'fixed':
      return `S/ ${num(discount.value)} OFF`;
    case 'nxm':
      return `${discount.buy}x${discount.pay}`;
    case 'free':
      return 'GRATIS';
  }
}
