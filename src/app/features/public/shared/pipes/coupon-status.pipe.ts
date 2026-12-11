import { Pipe, PipeTransform } from '@angular/core';
import type { CouponStatus } from '../../../../domain/contracts';
import { parseIsoDate, todayInLima } from '../../../../domain/dates';

export interface CouponStatusView {
  status: CouponStatus;
  validUntil?: string;
}

/**
 * `couponStatus` pipe (PLAN-FASES §5.3): uniform labels for the wallet and
 * the cashier panel — `"Disponible" | "Usado" | "Vencido"`.
 *
 * Impure because expiry is evaluated against the current date. The optional
 * `today` parameter exists for deterministic tests.
 */
@Pipe({ name: 'couponStatus', standalone: true, pure: false })
export class CouponStatusPipe implements PipeTransform {
  transform(coupon: CouponStatusView | null | undefined, today: Date = todayInLima()): string {
    if (!coupon) return '';
    if (coupon.status === 'redeemed') return 'Usado';
    if (coupon.status === 'expired') return 'Vencido';
    if (coupon.validUntil && parseIsoDate(coupon.validUntil).getTime() < today.getTime()) {
      return 'Vencido';
    }
    return 'Disponible';
  }
}
