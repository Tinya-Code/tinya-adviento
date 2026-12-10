import { TestBed } from '@angular/core/testing';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { CouponTicketComponent } from './coupon-ticket';
import type { Coupon } from '../../../domain/contracts';
import * as fs from 'fs';
import * as path from 'path';

describe('CouponTicketComponent', () => {
  const template = fs.readFileSync(
    path.join(process.cwd(), 'src/app/features/public/wallet/coupon-ticket.html'),
    'utf8',
  );

  const setup = async (coupon: Coupon) => {
    await TestBed.configureTestingModule({
      imports: [CouponTicketComponent],
      providers: [CampaignStore, { provide: CAMPAIGN_API, useValue: new MockCampaignApi() }],
    }).compileComponents();

    const store = TestBed.inject(CampaignStore);
    await store.load('aviento');

    const fixture = TestBed.createComponent(CouponTicketComponent);
    fixture.componentRef.setInput('coupon', coupon);
    fixture.detectChanges();
    return fixture;
  };

  const baseCoupon = (overrides: Partial<Coupon> = {}): Coupon => ({
    code: 'CP-01-ABCD',
    campaignId: 'mock-campaign',
    day: 1,
    status: 'issued',
    validFrom: '2026-12-01',
    validUntil: '2026-12-31',
    titulo: 'Corte de cabello',
    beneficio: '20% OFF',
    ...overrides,
  });

  it('renders code, beneficio and the live clock', async () => {
    const fixture = await setup(baseCoupon());
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CP-01-ABCD');
    expect(text).toContain('20% OFF');
    expect(text).toContain('Corte de cabello');
    expect(text).toContain('CUPÓN EN VIVO');
  });

  it('shows CANJEADO with the redeemed date when redeemed', async () => {
    const fixture = await setup(
      baseCoupon({ status: 'redeemed', redeemedAt: '2026-12-05T10:30:00-05:00' }),
    );
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CANJEADO');
    expect(text).toContain('2026');
  });

  it('shows VENCIDO when validUntil is in the past', async () => {
    const fixture = await setup(baseCoupon({ status: 'issued', validUntil: '2020-01-01' }));
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('VENCIDO');
  });

  it('hides the stamp when issued with a future validUntil', async () => {
    const fixture = await setup(baseCoupon());
    const el = fixture.nativeElement as HTMLElement;
    const sello = el.querySelector('.sello');
    expect(sello).not.toBeNull();
    expect(sello!.hasAttribute('hidden')).toBe(true);
    expect(sello!.textContent).toContain('VENCIDO'); // stamped label present but hidden
  });

  it('renders a QR svg with at least one rect', async () => {
    const fixture = await setup(baseCoupon());
    const el = fixture.nativeElement as HTMLElement;
    const svg = el.querySelector('svg');
    expect(svg).not.toBeNull();
    const rects = svg?.querySelectorAll('rect') ?? [];
    expect(rects.length).toBeGreaterThan(0);
  });

  it('omits the valid-until clause and shows only the address when validUntil is absent', async () => {
    const fixture = await setup(baseCoupon({ validUntil: undefined }));
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Válido hasta el');
    expect(text).toContain('Av. Los Pinos 123');
  });

  it('template does not use [innerHTML]', () => {
    expect(template).not.toContain('[innerHTML]');
    expect(template).not.toContain('innerHTML');
  });
});
