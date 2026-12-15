import { Component, computed, inject, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { COUPON_API } from '../../core/tokens';
import { CampaignStore } from '../../core/state/campaign.store';
import { CouponStatusPipe } from '../../features/public/shared/pipes/coupon-status.pipe';
import { DaysLeftPipe } from '../../features/public/shared/pipes/days-left.pipe';
import { UiButtonComponent } from '../../features/public/shared/ui/atoms';
import { TinyaCreditSignComponent } from '../../features/public/components/tinya-credit-sign';
import {
  AlreadyRedeemedError,
  CouponExpiredError,
  CouponNotFoundError,
  ForbiddenError,
  type Coupon,
} from '../../domain/contracts';

/** User-facing reason a redeem attempt failed (server is the authority). */
function mensajeDeCanje(err: unknown): string {
  if (err instanceof AlreadyRedeemedError) return 'Este cupón ya fue canjeado.';
  if (err instanceof CouponExpiredError) return 'Este cupón está vencido.';
  if (err instanceof ForbiddenError) return 'No tienes permiso para canjear este cupón.';
  if (err instanceof CouponNotFoundError) return 'Cupón no encontrado.';
  return 'No se pudo canjear el cupón.';
}

/**
 * QR destination (`/v/:code`): whoever scans the coupon looks it up here
 * through `CouponApi` and can redeem it from this card (Fase 4 — the API
 * enforces the role, 401/403 surfaces as `ForbiddenError`). It never imports
 * `app-coupon-ticket` (owned by another writer this phase).
 */
@Component({
  selector: 'app-coupon-view',
  imports: [CouponStatusPipe, DaysLeftPipe, UiButtonComponent, TinyaCreditSignComponent],
  templateUrl: './coupon-view.html',
  styleUrl: './coupon-view.css',
})
export class CouponViewComponent {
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

  /** Redeem button only for an issued coupon (Fase 4: no PIN, no session). */
  readonly puedeCanjear = computed(() => this.consulta.value()?.status === 'issued');
  readonly canjando = signal(false);
  readonly avisoCanje = signal('');

  /**
   * Canjea contra la API (`POST /coupons/:code/redeem`): el servidor decide;
   * aquí solo se muestra el resultado o el rechazo tipado (401/403 → permiso).
   */
  async canjear(): Promise<void> {
    const code = this.code();
    if (!code || this.canjando()) return;
    this.canjando.set(true);
    this.avisoCanje.set('');
    try {
      const canjeado = await this.couponApi.redeem(code);
      this.avisoCanje.set('¡Canje registrado!');
      // Apply the server answer directly: no loading flash after a redeem.
      this.consulta.set(canjeado);
    } catch (err) {
      this.avisoCanje.set(mensajeDeCanje(err));
    } finally {
      this.canjando.set(false);
    }
  }
}
