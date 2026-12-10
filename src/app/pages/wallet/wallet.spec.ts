import { TestBed } from '@angular/core/testing';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { COUPON_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { ModalService } from '../overlays/modal';
import { WalletComponent } from './wallet';
import type { Coupon, CouponApi } from '../../../domain/contracts';
import * as fs from 'fs';
import * as path from 'path';

/** Stub coupon API controlled by the test (fixed coupons we own). */
class StubCouponApi implements CouponApi {
  coupons: Coupon[] = [];
  async listMine(): Promise<Coupon[]> {
    return this.coupons;
  }
  async issue(): Promise<Coupon> {
    throw new Error('not used in wallet tests');
  }
  async getByCode(): Promise<Coupon> {
    throw new Error('not used in wallet tests');
  }
  async redeem(): Promise<Coupon> {
    throw new Error('not used in wallet tests');
  }
}

describe('WalletComponent', () => {
  const template = fs.readFileSync(
    path.join(process.cwd(), 'src/app/features/public/wallet/wallet.html'),
    'utf8',
  );

  const setup = async (coupons: Coupon[]) => {
    await TestBed.configureTestingModule({
      imports: [WalletComponent],
      providers: [
        CampaignStore,
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
        { provide: COUPON_API, useClass: StubCouponApi },
      ],
    }).compileComponents();

    const store = TestBed.inject(CampaignStore);
    await store.load('aviento');

    const stub = TestBed.inject(COUPON_API) as StubCouponApi;
    stub.coupons = coupons;

    const modal = TestBed.inject(ModalService);
    modal.close();

    const fixture = TestBed.createComponent(WalletComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return { fixture, stub, modal };
  };

  const baseCoupon = (overrides: Partial<Coupon> = {}): Coupon => ({
    code: 'CP-01',
    campaignId: 'mock-campaign',
    day: 3,
    status: 'issued',
    validFrom: '2026-12-01',
    validUntil: '2026-12-31',
    titulo: 'Corte de cabello',
    beneficio: '20% OFF',
    ...overrides,
  });

  it('lists the stub coupons with their couponStatus labels', async () => {
    const { fixture } = await setup([
      baseCoupon({ day: 3, status: 'issued', validUntil: '2026-12-31' }),
      baseCoupon({ code: 'CP-02', day: 7, status: 'redeemed' }),
      baseCoupon({ code: 'CP-03', day: 12, status: 'issued', validUntil: '2020-01-01' }),
    ]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('20% OFF · Corte de cabello');
    expect(text).toContain('Día 3 · Disponible');
    expect(text).toContain('Día 7 · Usado');
    expect(text).toContain('Día 12 · Vencido');
  });

  it('shows the empty state when there are no coupons', async () => {
    const { fixture } = await setup([]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Aún no tienes cupones. Abre las casillas disponibles 🎁');
  });

  it('clicking Ver sets ModalService.view() to { kind: dia, dia }', async () => {
    const { fixture, modal } = await setup([baseCoupon({ day: 5 })]);
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    expect(buttons.length).toBeGreaterThan(0);
    (buttons[0] as HTMLButtonElement).click();
    fixture.detectChanges();

    const view = modal.view();
    expect(view).toEqual({ kind: 'dia', dia: 5 });
  });

  it('template does not use [innerHTML]', () => {
    expect(template).not.toContain('[innerHTML]');
    expect(template).not.toContain('innerHTML');
  });
});
