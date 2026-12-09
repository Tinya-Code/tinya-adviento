import { Component, computed, inject, signal } from '@angular/core';
import { COUPON_API } from '../../../core/tokens';
import { CampaignStore } from '../../../core/state/campaign.store';
import {
  AlreadyRedeemedError,
  CouponExpiredError,
  CouponNotFoundError,
  InvalidCouponError,
  type Coupon,
} from '../../../domain/contracts';

export interface HistorialItem {
  code: string;
  beneficio: string;
  titulo: string;
  redeemedAtTexto: string;
}

/**
 * Cashier panel (port of `tpl-caja-panel` + `Caja.panel`, without the CSV
 * button — L12). Verifies and redeems coupons through `CouponApi` only;
 * history lives in this component's session (no list endpoint, no CSV).
 */
@Component({
  selector: 'app-cashier-panel',
  imports: [],
  templateUrl: './cashier-panel.html',
  styleUrl: './cashier-panel.css',
})
export class CashierPanel {
  private readonly couponApi = inject(COUPON_API);
  private readonly campaign = inject(CampaignStore);

  readonly config = this.campaign.config;

  readonly code = signal('');
  readonly coupon = signal<Coupon | null>(null);
  readonly notice = signal('');
  readonly historial = signal<HistorialItem[]>([]);
  private readonly codigoParaCanjear = signal('');
  private readonly puedeCanjear = signal(false);

  readonly metodoPin = computed(() => this.config()?.canje.metodo === 'pin');

  /** Redeem button shows only after a successful verify, never with método 'pin'. */
  readonly redeemVisible = computed(
    () => this.puedeCanjear() && !this.metodoPin() && !!this.coupon(),
  );

  readonly totalCanjeados = computed(() => this.historial().length);

  private leerCodigo(): string {
    return this.code().trim().toUpperCase();
  }

  private mensajeError(err: unknown): string {
    if (err instanceof CouponNotFoundError) return 'Código falso o mal escrito.';
    if (err instanceof AlreadyRedeemedError) {
      return `YA FUE USADO el ${new Date(err.redeemedAt).toLocaleString('es-PE')}`;
    }
    if (err instanceof CouponExpiredError) return 'Cupón vencido.';
    if (err instanceof InvalidCouponError) return err.message;
    return String(err ?? 'Error inesperado.');
  }

  async onVerificar(event: Event): Promise<void> {
    event.preventDefault();
    const codigo = this.leerCodigo();
    this.coupon.set(null);
    this.puedeCanjear.set(false);
    this.notice.set('');
    try {
      const c = await this.couponApi.getByCode(codigo);
      this.codigoParaCanjear.set(codigo);
      this.coupon.set(c);
      this.notice.set(`VÁLIDO: ${c.beneficio} en ${c.titulo}. ${c.condiciones ?? ''}`);
      this.puedeCanjear.set(!this.metodoPin());
    } catch (err) {
      this.notice.set(this.mensajeError(err));
    }
  }

  /** Typing stores the code and hides the redeem button and notice (line 942). */
  onCodigoInput(event: Event): void {
    this.code.set((event.target as HTMLInputElement).value);
    this.puedeCanjear.set(false);
    this.notice.set('');
    this.coupon.set(null);
  }

  async onCanjear(): Promise<void> {
    const codigo = this.codigoParaCanjear();
    if (!codigo) return;
    this.puedeCanjear.set(false);
    try {
      await this.couponApi.redeem(codigo);
      this.notice.set('Canje registrado. Aplique el descuento.');
      const c = this.coupon();
      if (c) {
        this.historial.update((items) => [
          {
            code: c.code,
            beneficio: c.beneficio,
            titulo: c.titulo,
            redeemedAtTexto: new Date(c.redeemedAt ?? new Date().toISOString()).toLocaleString(
              'es-PE',
            ),
          },
          ...items,
        ]);
      }
    } catch (err) {
      this.notice.set(this.mensajeError(err));
    }
  }
}
