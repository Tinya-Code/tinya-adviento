import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { CampaignStore } from '../../core/state/campaign.store';
import { CAMPAIGN_API, COUPON_API } from '../../core/tokens';
import {
  CouponNotFoundError,
  ForbiddenError,
  type Coupon,
  type CouponApi,
} from '../../domain/contracts';
import { CouponViewComponent } from './coupon-view';

class StubCouponApi implements CouponApi {
  private readonly byCode: Record<string, Coupon>;
  constructor(
    byCode: Record<string, Coupon>,
    private readonly redeemError?: Error,
  ) {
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
    if (this.redeemError) throw this.redeemError;
    const c = this.byCode[code];
    if (!c) throw new CouponNotFoundError(code);
    // New object: never mutate the shared fixture.
    const updated: Coupon = {
      ...c,
      status: 'redeemed',
      redeemedAt: '2026-12-09T10:00:00.000Z',
    };
    this.byCode[code] = updated;
    return updated;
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

function campaign() {
  return {
    id: 'c1',
    slug: 's',
    status: 'live' as const,
    config: { negocio: { nombre: 'Peluquería Estilo Norte' } },
    openedDays: [],
  } as unknown;
}

function setupRoute(paramMap: ParamMap) {
  const source = new BehaviorSubject<ParamMap>(paramMap);
  return {
    source,
    provider: {
      provide: ActivatedRoute,
      useValue: {
        snapshot: { paramMap: source.value },
        paramMap: source.asObservable(),
      },
    },
  };
}

async function setup(
  code: string | undefined,
  loadCampaign = true,
  redeemError?: Error,
) {
  const route = setupRoute(
    code === undefined ? convertToParamMap({}) : convertToParamMap({ code }),
  );
  await TestBed.configureTestingModule({
    imports: [CouponViewComponent],
    providers: [
      CampaignStore,
      { provide: CAMPAIGN_API, useValue: { getBySlug: async () => campaign() } },
      {
        provide: COUPON_API,
        useValue: new StubCouponApi({ [cupoValido.code]: cupoValido }, redeemError),
      },
      route.provider,
    ],
  }).compileComponents();
  if (loadCampaign) await TestBed.inject(CampaignStore).load('s');
  return route.source;
}

describe('CouponViewComponent', () => {
  it('no asume un negocio sin :slug en la ruta (multi-tenant-links S1)', async () => {
    // Supersedes R3-cashier-routes-never-load-campaign: that fix loaded the
    // *deployment* slug, which under multi-tenant would be the wrong
    // business. `/v/:code` has no tenant → no load, name hidden (S1).
    await setup(cupoValido.code, false);
    expect(TestBed.inject(CampaignStore).campaign()).toBeNull();

    const fixture = TestBed.createComponent(CouponViewComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(CampaignStore).campaign()).toBeNull();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Peluquería Estilo Norte');
    expect(text).toContain(cupoValido.code);
  });

  it('muestra businessName del cupón en recarga fría sin cargar CampaignStore', async () => {
    const route = setupRoute(convertToParamMap({ code: 'CP-01-COLD-RELOAD' }));
    const coldCoupon: Coupon = {
      ...cupoValido,
      code: 'CP-01-COLD-RELOAD',
      businessName: 'Café Sol',
      campaignSlug: 'cafe-sol',
    };
    await TestBed.configureTestingModule({
      imports: [CouponViewComponent],
      providers: [
        CampaignStore,
        { provide: CAMPAIGN_API, useValue: { getBySlug: async () => campaign() } },
        { provide: COUPON_API, useValue: new StubCouponApi({ [coldCoupon.code]: coldCoupon }) },
        route.provider,
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CouponViewComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(CampaignStore).campaign()).toBeNull();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Café Sol');
  });

  it('renders los detalles y el estado de un cupón encontrado', async () => {
    const paramMap$ = await setup(cupoValido.code);
    const fixture = TestBed.createComponent(CouponViewComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(cupoValido.code);
    expect(text).toContain(cupoValido.beneficio);
    expect(text).toContain(cupoValido.titulo);
    expect(text).toContain(cupoValido.condiciones);
    expect(text).toContain('Disponible');
    expect(text).toContain('Peluquería Estilo Norte');
  });

  it('muestra "Cupón no encontrado." cuando la API lanza CouponNotFoundError', async () => {
    const paramMap$ = await setup('NOEXISTE-XXXX');
    const fixture = TestBed.createComponent(CouponViewComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Cupón no encontrado.');
  });

  it('no falla sin código de ruta', async () => {
    const paramMap$ = await setup(undefined);
    const fixture = TestBed.createComponent(CouponViewComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Cupón no encontrado.');
    expect(text).not.toContain('Cargando…');
  });

  it('canjea el cupón desde la vista del QR y lo sella como usado', async () => {
    await setup(cupoValido.code);
    const fixture = TestBed.createComponent(CouponViewComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const boton = () =>
      [...root.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Canjear'),
      );
    expect(boton()).toBeDefined();

    boton()!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = root.textContent ?? '';
    expect(text).toContain('Canje registrado');
    expect(text).toContain('Usado');
    expect(boton()).toBeUndefined();
  });

  it('muestra "No tienes permiso…" cuando la API rechaza el canje (401/403)', async () => {
    await setup(cupoValido.code, true, new ForbiddenError(403));
    const fixture = TestBed.createComponent(CouponViewComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const boton = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Canjear'),
    );
    expect(boton).toBeDefined();

    boton!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = root.textContent ?? '';
    expect(text).toContain('No tienes permiso para canjear este cupón.');
    expect(text).not.toContain('Canje registrado');
  });
});
