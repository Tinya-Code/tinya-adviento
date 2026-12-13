import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { COUPON_API } from '../../../../../core/tokens';
import { CampaignStore } from '../../../../../core/state/campaign.store';
import { campaignEndISO } from '../../../../../domain/campaign-rules';
import { formatDayMonth, parseIsoDate } from '../../../../../domain/dates';
import type { DayContent } from '../../../../../domain/campaign.types';
import type { Coupon } from '../../../../../domain/contracts';
import { CouponTicketComponent } from './coupon-ticket';

/**
 * Cupón del día (Fase 3): emite el cupón contra `COUPON_API` y, una vez
 * resuelto, renderiza `<app-coupon-ticket>` en lugar de la tarjeta estática.
 *
 * Mientras se emite (o si falla) se conserva la tarjeta estática de Fase 2
 * (comportamiento actual, seguro para regresiones). La emisión ocurre una
 * sola vez por instancia de componente.
 *
 * Nunca `canje.pin`/`canje.secreto`: el código lo emite la API.
 */
@Component({
  selector: 'app-cupon-day',
  standalone: true,
  imports: [CouponTicketComponent],
  templateUrl: './cupon.html',
})
export class CouponDayComponent {
  readonly content = input.required<DayContent>();
  /** Día del calendario (necesario para `issue`). Opcional: si falta, se
   *  conserva la tarjeta estática (por compatibilidad con ContentRendererComponent). */
  readonly dia = input<number>();

  private readonly campaign = inject(CampaignStore);
  /** Optional: `ContentRendererComponent` (Fase 2) does not wire `COUPON_API`; when
   *  absent the static card is preserved. Provided by the Fase 3 wiring. */
  private readonly couponApi = inject(COUPON_API, { optional: true }) ?? null;

  readonly config = this.campaign.config;

  readonly negocio = computed(() => this.config()?.negocio ?? null);

  /** Cupón emitido por la API; `null` mientras no se haya resuelto. */
  readonly coupon = signal<Coupon | null>(null);
  readonly loading = signal(false);
  readonly issueError = signal(false);

  /** Se ejecuta una sola vez por instancia: evita re-emitir en cada CD. */
  private readonly issued = signal(false);

  constructor() {
    effect(() => {
      if (this.issued()) return;
      const campaign = this.campaign.campaign();
      const dia = this.dia();
      if (!this.couponApi || !campaign || dia === undefined) return;

      this.issued.set(true);
      this.loading.set(true);
      this.couponApi
        .issue(campaign.id, dia)
        .then((c) => {
          this.coupon.set(c);
          this.loading.set(false);
        })
        .catch(() => {
          this.issueError.set(true);
          this.loading.set(false);
        });
    });
  }

  /** `Válido hasta el …` from `content.vence` or the campaign's last day
   * (`campaignEndISO`): redemption is QR-only, so `canje.vence` no longer
   * exists. Falls back to an empty string when the campaign has no config. */
  readonly venceText = computed(() => {
    const config = this.config();
    if (!config) return '';
    const iso = this.content().vence ?? campaignEndISO(config.calendario);
    return `Válido hasta el ${formatDayMonth(parseIsoDate(iso))}`;
  });
}
