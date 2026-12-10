import { TestBed } from '@angular/core/testing';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { COUPON_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { CouponDayComponent } from './cupon';
import type { Coupon, CouponApi } from '../../../domain/contracts';
import type { DayContent } from '../../../domain/campaign.types';
import * as fs from 'fs';
import * as path from 'path';

/** Stub coupon API that records `issue` calls (coupons we control). */
class StubCouponApi implements CouponApi {
  issueCalls: [string, number][] = [];
  next: Coupon | undefined = undefined;
  shouldReject = false;

  async issue(campaignId: string, day: number): Promise<Coupon> {
    this.issueCalls.push([campaignId, day]);
    if (this.shouldReject) throw new Error('boom');
    return (
      this.next ?? {
        code: 'CP-STUB',
        campaignId,
        day,
        status: 'issued',
        validFrom: '2026-12-01',
        validUntil: '2026-12-31',
        titulo: 'Corte de cabello',
        beneficio: '20% OFF',
      }
    );
  }
  async getByCode(): Promise<Coupon> {
    throw new Error('not used');
  }
  async listMine(): Promise<Coupon[]> {
    return [];
  }
  async redeem(): Promise<Coupon> {
    throw new Error('not used');
  }
}

describe('CouponDayComponent', () => {
  const template = fs.readFileSync(
    path.join(process.cwd(), 'src/app/features/public/content/cupon.html'),
    'utf8',
  );

  const content: DayContent = {
    tipo: 'cupon',
    titulo: 'Corte de cabello',
    beneficio: '20% OFF',
    condiciones: 'No acumulable con otras promociones.',
    vence: '2026-12-31',
  };

  const setup = async (dia: number) => {
    await TestBed.configureTestingModule({
      imports: [CouponDayComponent],
      providers: [
        CampaignStore,
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
        { provide: COUPON_API, useClass: StubCouponApi },
      ],
    }).compileComponents();

    const store = TestBed.inject(CampaignStore);
    await store.load('aviento');

    const stub = TestBed.inject(COUPON_API) as StubCouponApi;
    const fixture = TestBed.createComponent(CouponDayComponent);
    fixture.componentRef.setInput('content', content);
    fixture.componentRef.setInput('dia', dia);
    // DetectChanges is intentionally NOT called here: tests configure the
    // stub (next / shouldReject) before the effect issues the coupon.
    return { fixture, stub, store };
  };

  it('calls issue(campaignId, day) and renders the ticket with the returned code', async () => {
    const { fixture, stub } = await setup(1);
    stub.next = {
      code: 'CP-TICKET-99',
      campaignId: 'mock-campaign',
      day: 1,
      status: 'issued',
      validFrom: '2026-12-01',
      validUntil: '2026-12-31',
      titulo: 'Corte de cabello',
      beneficio: '20% OFF',
    };
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(stub.issueCalls).toEqual([['mock-campaign', 1]]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CP-TICKET-99');
    expect(text).toContain('20% OFF');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-coupon-ticket')).not.toBeNull();
  });

  it('keeps the static card when issue rejects', async () => {
    const { fixture, stub } = await setup(2);
    stub.shouldReject = true;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Corte de cabello');
    expect(text).toContain('Válido hasta el');
    expect(fixture.nativeElement.querySelector('app-coupon-ticket')).toBeNull();
  });

  it('template does not use [innerHTML]', () => {
    expect(template).not.toContain('[innerHTML]');
    expect(template).not.toContain('innerHTML');
  });
});
