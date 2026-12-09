import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API, COUPON_API } from '../../../core/tokens';
import { CouponNotFoundError, type Coupon, type CouponApi } from '../../../domain/contracts';
import { CouponView } from './coupon-view';

class StubCouponApi implements CouponApi {
  private readonly byCode: Record<string, Coupon>;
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
  async redeem(): Promise<Coupon> {
    throw new Error('no se usa en esta prueba');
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

async function setup(code: string | undefined, loadCampaign = true) {
  const route = setupRoute(
    code === undefined ? convertToParamMap({}) : convertToParamMap({ code }),
  );
  await TestBed.configureTestingModule({
    imports: [CouponView],
    providers: [
      CampaignStore,
      { provide: CAMPAIGN_API, useValue: { getBySlug: async () => campaign() } },
      { provide: COUPON_API, useValue: new StubCouponApi({ [cupoValido.code]: cupoValido }) },
      route.provider,
    ],
  }).compileComponents();
  if (loadCampaign) await TestBed.inject(CampaignStore).load('s');
  return route.source;
}

/** The component loads the campaign itself; `ensureLoaded` is fire-and-forget. */
async function settleCampaign(): Promise<void> {
  const store = TestBed.inject(CampaignStore);
  for (let i = 0; i < 40 && !store.campaign(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

describe('CouponView', () => {
  it('carga la campaña sin :slug para mostrar el negocio (regresión R3-cashier-routes-never-load-campaign)', async () => {
    await setup(cupoValido.code, false);
    expect(TestBed.inject(CampaignStore).campaign()).toBeNull();

    const fixture = TestBed.createComponent(CouponView);
    fixture.detectChanges();
    await settleCampaign();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(CampaignStore).campaign()).not.toBeNull();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Peluquería Estilo Norte');
    expect(text).toContain(cupoValido.code);
  });

  it('renders los detalles y el estado de un cupón encontrado', async () => {
    const paramMap$ = await setup(cupoValido.code);
    const fixture = TestBed.createComponent(CouponView);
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
    const fixture = TestBed.createComponent(CouponView);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Cupón no encontrado.');
  });

  it('no falla sin código de ruta', async () => {
    const paramMap$ = await setup(undefined);
    const fixture = TestBed.createComponent(CouponView);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Cupón no encontrado.');
    expect(text).not.toContain('Cargando…');
  });
});
