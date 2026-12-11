import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import * as QRCode from 'qrcode';
import type { Coupon } from '../../../../../domain/contracts';
import { parseIsoDate, todayInLima, formatDayMonth } from '../../../../../domain/dates';
import { CampaignStore } from '../../../../../core/state/campaign.store';
import { DaysLeftPipe } from '../../pipes/days-left.pipe';

/**
 * Port of `tpl-cupon` + `CONTENIDOS.cupon` render logic.
 *
 * QR is built from `QRCode.create()` modules rendered as `<rect>` elements
 * (never `[innerHTML]` / `bypassSecurityTrust*` with campaign data).
 * The live clock updates every second and is cleared on destroy.
 * Stamp: `CANJEADO` (redeemed, with `redeemedAt` date) or `VENCIDO`
 * (past `validUntil`), hidden otherwise.
 */
@Component({
  selector: 'app-coupon-ticket',
  standalone: true,
  imports: [DaysLeftPipe],
  templateUrl: './coupon-ticket.html',
  styleUrl: './coupon-ticket.css',
})
export class CouponTicketComponent {
  readonly coupon = input.required<Coupon>();
  private readonly campaign = inject(CampaignStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly clock = signal<string>(this.clockText());
  private clockInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Restart the live clock whenever the coupon changes (one ticket per day
    // normally, but keep it correct if the input is swapped).
    effect(() => {
      this.coupon();
      this.startClock();
    });
    this.destroyRef.onDestroy(() => this.stopClock());
  }

  readonly negocio = computed(() => this.campaign.config()?.negocio ?? null);

  /** ISO date string for `validUntil`, or `null` when absent. */
  readonly validUntilIso = computed(() => this.coupon().validUntil ?? null);

  /** Human-readable expiry clause. */
  readonly venceText = computed(() => {
    const validUntil = this.validUntilIso();
    if (!validUntil) return '';
    return `Válido hasta el ${formatDayMonth(parseIsoDate(validUntil))}`;
  });

  /** Whether the stamp must be shown at all. */
  readonly showSello = computed(() => {
    const coupon = this.coupon();
    const validUntil = this.validUntilIso();
    const expiredByDate = validUntil != null && todayInLima() > parseIsoDate(validUntil);
    return coupon.status === 'redeemed' || expiredByDate;
  });

  /** Stamp label: `CANJEADO` (redeemed) / `VENCIDO` (expired). */
  readonly selloText = computed(() => {
    const coupon = this.coupon();
    if (coupon.status === 'redeemed') return 'CANJEADO';
    return 'VENCIDO';
  });

  /** Date line shown inside the stamp when redeemed. */
  readonly selloDate = computed(() => {
    const coupon = this.coupon();
    if (coupon.status !== 'redeemed' || !coupon.redeemedAt) return '';
    return new Date(coupon.redeemedAt).toLocaleString('es-PE');
  });

  /** QR data URL: `${origin}/v/${code}`. */
  readonly qrData = computed(() => `${location.origin}/v/${this.coupon().code}`);

  /** Dark modules from `QRCode.create()` as `{x, y}` for `<rect>` rendering. */
  readonly qrModules = computed(() => {
    try {
      const qr = QRCode.create(this.qrData());
      const modules = qr.modules;
      const size = modules.size;
      const cells: { x: number; y: number }[] = [];
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          if (modules.get(row, col)) cells.push({ x: col, y: row });
        }
      }
      return { size, cells };
    } catch {
      return { size: 0, cells: [] };
    }
  });

  private startClock(): void {
    this.stopClock();
    this.clockInterval = setInterval(() => {
      this.clock.set(this.clockText());
    }, 1000);
  }

  private stopClock(): void {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }

  private clockText(): string {
    return `● CUPÓN EN VIVO · ${new Date().toLocaleTimeString('es-PE')}`;
  }
}
