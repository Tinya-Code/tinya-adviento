import { TestBed } from '@angular/core/testing';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API, COUPON_API } from '../../../core/tokens';
import {
  AlreadyRedeemedError,
  CouponExpiredError,
  CouponNotFoundError,
  type Coupon,
  type CouponApi,
} from '../../../domain/contracts';
import { CashierPanel } from './cashier-panel';

class StubCouponApi implements CouponApi {
  private readonly byCode: Record<string, Coupon>;
  private readonly redeemido = new Set<string>();
  constructor(byCode: Record<string, Coupon>) {
    this.byCode = byCode;
  }
  async issue(): Promise<Coupon> {
    throw new Error('no se usa en esta prueba');
  }
  async getByCode(code: string): Promise<Coupon> {
    const c = this.byCode[code];
    if (!c) throw new CouponNotFoundError(code);
    return c;
  }
  async listMine(): Promise<Coupon[]> {
    return [];
  }
  async redeem(code: string): Promise<Coupon> {
    const c = this.byCode[code];
    if (!c) throw new CouponNotFoundError(code);
    if (this.redeemido.has(code)) {
      throw new AlreadyRedeemedError(code, c.redeemedAt ?? '2026-12-01T10:00:00Z');
    }
    if (c.status === 'expired') {
      throw new CouponExpiredError(code, c.validUntil ?? '2026-12-01');
    }
    this.redeemido.add(code);
    return { ...c, status: 'redeemed', redeemedAt: '2026-12-01T10:00:00Z' };
  }
}

const cupoValido: Coupon = {
  code: 'CP-01-AAAA-BBBB',
  campaignId: 'c1',
  day: 1,
  status: 'issued',
  validFrom: '2026-12-01',
  validUntil: '2026-12-31',
  titulo: 'Corte de cabello',
  beneficio: '20% OFF',
  condiciones: 'No acumulable con otras promociones.',
};

function campaign(metodo: 'ambos' | 'pin') {
  return {
    id: 'c1',
    slug: 's',
    status: 'live' as const,
    config: {
      canje: { metodo, vence: '2026-12-31' },
      negocio: { nombre: 'Peluquería Estilo Norte' },
    },
    openedDays: [],
  } as unknown;
}

async function setup(metodo: 'ambos' | 'pin') {
  await TestBed.configureTestingModule({
    imports: [CashierPanel],
    providers: [
      CampaignStore,
      {
        provide: CAMPAIGN_API,
        useValue: { getBySlug: async () => campaign(metodo) },
      },
      { provide: COUPON_API, useValue: new StubCouponApi({ [cupoValido.code]: cupoValido }) },
    ],
  }).compileComponents();
  await TestBed.inject(CampaignStore).load('s');
}

describe('CashierPanel', () => {
  it('código válido (método ambos): aviso VÁLIDO y botón de canje visible', async () => {
    await setup('ambos');
    const fixture = TestBed.createComponent(CashierPanel);
    const comp = fixture.componentInstance;
    comp.code.set(cupoValido.code);
    await comp.onVerificar(new Event('submit') as Event);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(`VÁLIDO: ${cupoValido.beneficio} en ${cupoValido.titulo}`);
    expect(text).toContain(cupoValido.condiciones);
    expect(fixture.nativeElement.querySelector('button.btn-rojo')).not.toBeNull();
    expect(text).toContain('Aplicar descuento y marcar usado');
  });

  it('canjear: aviso "Canje registrado" e historial a 1', async () => {
    await setup('ambos');
    const fixture = TestBed.createComponent(CashierPanel);
    const comp = fixture.componentInstance;
    comp.code.set(cupoValido.code);
    await comp.onVerificar(new Event('submit') as Event);
    fixture.detectChanges();

    await comp.onCanjear();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Canje registrado. Aplique el descuento.');
    expect(comp.totalCanjeados()).toBe(1);
    expect(text).toContain(`${cupoValido.beneficio} · ${cupoValido.titulo}`);
  });

  it('segundo canje del mismo código: "YA FUE USADO"', async () => {
    await setup('ambos');
    const fixture = TestBed.createComponent(CashierPanel);
    const comp = fixture.componentInstance;
    comp.code.set(cupoValido.code);
    await comp.onVerificar(new Event('submit') as Event);
    fixture.detectChanges();

    await comp.onCanjear();
    await comp.onCanjear();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('YA FUE USADO');
  });

  it('método pin: el botón de canje se mantiene oculto', async () => {
    await setup('pin');
    const fixture = TestBed.createComponent(CashierPanel);
    const comp = fixture.componentInstance;
    comp.code.set(cupoValido.code);
    await comp.onVerificar(new Event('submit') as Event);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(`VÁLIDO: ${cupoValido.beneficio}`);
    expect(fixture.nativeElement.querySelector('button.btn-rojo')).toBeNull();
  });

  it('código desconocido: "Código falso o mal escrito."', async () => {
    await setup('ambos');
    const fixture = TestBed.createComponent(CashierPanel);
    const comp = fixture.componentInstance;
    comp.code.set('NOEXISTE-XXXX');
    await comp.onVerificar(new Event('submit') as Event);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Código falso o mal escrito.');
    expect(fixture.nativeElement.querySelector('button.btn-rojo')).toBeNull();
  });

  it('escribir en el input alimenta la verificación (regresión R3-cashier-code-never-bound)', async () => {
    await setup('ambos');
    const fixture = TestBed.createComponent(CashierPanel);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[name="codigo"]') as HTMLInputElement;
    input.value = `  ${cupoValido.code.toLowerCase()}  `;
    input.dispatchEvent(new Event('input'));

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await new Promise((resolve) => setTimeout(resolve, 5));
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(`VÁLIDO: ${cupoValido.beneficio} en ${cupoValido.titulo}`);
    expect(fixture.nativeElement.querySelector('button.btn-rojo')).not.toBeNull();
  });

  it('no existe botón "Descargar CSV" (L12)', async () => {
    await setup('ambos');
    const fixture = TestBed.createComponent(CashierPanel);
    const comp = fixture.componentInstance;
    comp.code.set(cupoValido.code);
    await comp.onVerificar(new Event('submit') as Event);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Descargar CSV');
    expect(text).not.toContain('CSV');
  });
});
