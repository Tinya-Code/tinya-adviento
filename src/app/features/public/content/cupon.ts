import { Component, computed, inject, input } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';
import { formatDayMonth, parseIsoDate } from '../../../domain/dates';
import type { DayContent } from '../../../domain/campaign.types';

/** Cupón del día (Fase 2 = tarjeta estática): negocio, beneficio, título,
 * condiciones, vencimiento y dirección. Sin código, QR, reloj en vivo, sello ni
 * formulario de canje (esos son Fase 3). Nunca `canje.pin`/`canje.secreto`. */
@Component({
  selector: 'app-cupon-day',
  imports: [],
  templateUrl: './cupon.html',
})
export class CouponDay {
  readonly content = input.required<DayContent>();
  private readonly campaign = inject(CampaignStore);

  readonly config = this.campaign.config;

  readonly negocio = computed(() => this.config()?.negocio ?? null);

  /** `Válido hasta el …` from `content.vence ?? config.canje.vence`. */
  readonly venceText = computed(() => {
    const config = this.config();
    if (!config) return '';
    const iso = this.content().vence ?? config.canje.vence;
    return `Válido hasta el ${formatDayMonth(parseIsoDate(iso))}`;
  });
}
