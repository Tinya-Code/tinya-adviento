import { Component, computed, effect, inject, signal } from '@angular/core';
import { COUPON_API } from '../../core/tokens';
import { CampaignStore } from '../../core/state/campaign.store';
import { ModalService } from '../../features/public/overlays/modal';
import { CouponStatusPipe } from '../../features/public/shared/pipes/coupon-status.pipe';
import { UiButtonComponent } from '../../features/public/shared/ui/atoms';
import type { Coupon } from '../../domain/contracts';

/**
 * Port of `verCupones` (909–919): a routed wallet view at `/c/:slug/cupones`.
 * Lists the campaign coupons issued to this client, each opening its day in
 * the shared modal via `ModalService.open({ kind: 'dia', dia })`.
 */
@Component({
  selector: 'app-wallet',
  standalone: true,
  imports: [CouponStatusPipe, UiButtonComponent],
  templateUrl: './wallet.html',
})
export class WalletComponent {
  private readonly campaign = inject(CampaignStore);
  private readonly couponApi = inject(COUPON_API);
  private readonly modal = inject(ModalService);

  readonly coupons = signal<Coupon[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly campaignLoaded = computed(() => Boolean(this.campaign.campaign()));

  constructor() {
    effect(() => {
      // (Re)load once per campaign instance: keying on the campaign signal
      // avoids a required input the route never binds (NG0950).
      const campaign = this.campaign.campaign();
      if (!campaign) return;

      this.loading.set(true);
      this.error.set(null);
      this.couponApi
        .listMine(campaign.id)
        .then((list) => {
          this.coupons.set(list);
          this.loading.set(false);
        })
        .catch(() => {
          this.error.set('No se pudieron cargar los cupones. Intenta de nuevo.');
          this.loading.set(false);
        });
    });
  }

  readonly hasCoupons = computed(() => this.coupons().length > 0);

  openDay(coupon: Coupon): void {
    this.modal.open({ kind: 'dia', dia: coupon.day });
  }
}
