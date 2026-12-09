import { Component, computed, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { COUPON_API } from '../../../core/tokens';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CouponStatusPipe } from '../../../shared/pipes/coupon-status.pipe';
import { DaysLeftPipe } from '../../../shared/pipes/days-left.pipe';
import { CouponNotFoundError, type Coupon } from '../../../domain/contracts';

/**
 * QR destination for cashiers (`/v/:code`). Validates the code through
 * `CouponApi` and renders its own validation card — it never imports
 * `app-coupon-ticket` (owned by another writer this phase).
 */
@Component({
  selector: 'app-coupon-view',
  imports: [CouponStatusPipe, DaysLeftPipe],
  templateUrl: './coupon-view.html',
})
export class CouponView {
  private readonly route = inject(ActivatedRoute);
  private readonly couponApi = inject(COUPON_API);
  private readonly campaign = inject(CampaignStore);

  constructor() {
    // `/v/:code` sits outside `/c/:slug/**`: load campaign context for the
    // business name and vigencia (no-op when it is already loaded).
    void this.campaign.ensureLoaded();
  }

  readonly config = this.campaign.config;

  readonly paramMap = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  readonly code = computed(() => this.paramMap()?.get('code') ?? undefined);

  readonly consulta = resource({
    params: () => this.code(),
    loader: async ({ params }) => {
      if (!params) return undefined as Coupon | undefined;
      return this.couponApi.getByCode(params);
    },
  });

  readonly coupon = computed(() => this.consulta.value());

  readonly mensaje = computed(() => {
    const err = this.consulta.error();
    if (!err) return '';
    if (err instanceof CouponNotFoundError) return 'Cupón no encontrado.';
    return 'No se pudo validar el cupón.';
  });

  readonly redeemedAtTexto = computed(() => {
    const c = this.coupon();
    return c?.redeemedAt ? new Date(c.redeemedAt).toLocaleString('es-PE') : '';
  });
}
