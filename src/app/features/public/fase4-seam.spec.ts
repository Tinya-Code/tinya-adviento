import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { CampaignStore } from '../../core/state/campaign.store';
import { CalendarStore } from '../../core/state/calendar.store';
import { CAMPAIGN_API, COUPON_API } from '../../core/tokens';
import { MockCampaignApi } from '../../data/mocks/mock-campaign-api';
import { MockCouponApi } from '../../data/mocks/mock-coupon-api';
import type { CampaignApi } from '../../domain/contracts';
import type { Campaign } from '../../domain/campaign.types';

/**
 * Fase 4 seam: the parent-owned wiring the parallel writers could not test
 * together — the public-first routing (no forced redirect to `/login`),
 * the "Entrar" nav button, `campaignLiveGuard` on `/c/:slug/**`, and the
 * wildcard fallback.
 */
describe('Fase 4 seam', () => {
  const configure = (campaignApi: CampaignApi = new MockCampaignApi()) =>
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        CampaignStore,
        CalendarStore,
        { provide: CAMPAIGN_API, useValue: campaignApi },
        { provide: COUPON_API, useFactory: () => new MockCouponApi() },
      ],
    });

  /** Bounded poll: the campaign arrives through an async `resource()`. */
  const settle = async (harness: RouterTestingHarness, selector: string) => {
    const root = harness.fixture.nativeElement as HTMLElement;
    for (let i = 0; i < 60 && !root.querySelector(selector); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      harness.detectChanges();
    }
    harness.detectChanges();
    return root.querySelector(selector);
  };

  /** Campaign whose status is not `live` (draft). */
  class DraftCampaignApi implements CampaignApi {
    private readonly inner = new MockCampaignApi();

    async getBySlug(slug: string): Promise<Campaign> {
      const campaign = await this.inner.getBySlug(slug);
      return { ...campaign, status: 'draft' };
    }

    async openDay(campaignId: string, day: number): Promise<number[]> {
      return this.inner.openDay(campaignId, day);
    }
  }

  it('opens the public campaign at / instead of login', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/');
    expect(await settle(harness, 'app-home')).not.toBeNull();
    expect(TestBed.inject(Router).url).toBe('/c/aviento');
  });

  it('nav exposes an "Entrar" link to /login', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/c/aviento');
    const nav = await settle(harness, 'app-public-nav');
    expect(nav).not.toBeNull();

    const entrar = [...nav!.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Entrar'),
    );
    expect(entrar?.getAttribute('href')).toBe('/login');
  });

  it('redirects a non-live campaign to the /cerrada page', async () => {
    configure(new DraftCampaignApi());
    const harness = await RouterTestingHarness.create('/c/aviento/calendario');
    expect(await settle(harness, 'app-campaign-closed')).not.toBeNull();
    expect(TestBed.inject(Router).url).toBe('/cerrada');
  });

  it('falls back to the public campaign for unknown URLs, never login', async () => {
    configure();
    await RouterTestingHarness.create('/ruta-que-no-existe');
    expect(TestBed.inject(Router).url).toBe('/c/aviento');
  });
});
