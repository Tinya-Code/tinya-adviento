import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';
import { routes } from '../../app.routes';
import { AuthOrchestratorService } from '../../core/orchestrators/auth-orchestrator.service';
import { CampaignStore } from '../../core/state/campaign.store';
import { CalendarStore } from '../../core/state/calendar.store';
import { CAMPAIGN_API, COUPON_API } from '../../core/tokens';
import { MockCampaignApi } from '../../data/mocks/mock-campaign-api';
import { MOCK_SLUG } from '../../data/mocks/mock-campaigns';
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
  /**
   * The slug is deployment config: CI generates the environments from
   * `.env.example` placeholders, so expectations must follow the generated
   * value instead of hardcoding the deployed campaign.
   */
  const slug = environment.campaignSlug;

  const configure = (campaignApi: CampaignApi = new MockCampaignApi(), authenticated = true) =>
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        CampaignStore,
        CalendarStore,
        { provide: CAMPAIGN_API, useValue: campaignApi },
        { provide: COUPON_API, useFactory: () => new MockCouponApi() },
        {
          provide: AuthOrchestratorService,
          useValue: {
            useMocks: () => true,
            isAuthenticated: () => authenticated,
            role: () => (authenticated ? 'usuario' : ''),
            user: () => (authenticated ? { id: 'u1', role: 'usuario' } : null),
          },
        },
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
      // The live guard loads the *configured* slug (`store.ensureLoaded`),
      // which in CI is the `.env.example` placeholder the mock does not know.
      // Fall back to the fixture so the draft scenario resolves whatever
      // config generated the environments.
      const campaign = await this.inner
        .getBySlug(slug)
        .catch(() => this.inner.getBySlug(MOCK_SLUG));
      return { ...campaign, status: 'draft' };
    }

    async openDay(campaignId: string, day: number): Promise<number[]> {
      return this.inner.openDay(campaignId, day);
    }
  }

  it('campaign slug comes from the generated environment', () => {
    // Guards the self-reference below: an empty slug would make every
    // `/c/${slug}` expectation trivially pass.
    expect(slug).toBeTruthy();
  });

  it('opens the public campaign at / instead of login without calendar shell', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/');
    expect(await settle(harness, 'app-landing-page')).not.toBeNull();
    const root = harness.fixture.nativeElement as HTMLElement;
    expect(root.querySelector('app-landing-header')).not.toBeNull();
    expect(root.querySelector('app-campaign-header')).toBeNull();
    expect(root.querySelector('app-public-nav')).toBeNull();
    expect(root.querySelector('app-house-footer')).toBeNull();
    expect(TestBed.inject(Router).url).toBe(`/c/${slug}`);
  });

  it('landing header exposes "Ingresar" button and calendar actions omit prototype Entrar', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/c/aviento');
    const header = await settle(harness, 'app-landing-header');
    expect(header?.textContent).toContain('Ingresar');

    await harness.navigateByUrl('/c/aviento/calendario');
    const actions = await settle(harness, 'app-calendar-actions');
    expect(actions).not.toBeNull();
    expect(actions!.textContent).not.toContain('Entrar');
  });

  it('blocks unauthenticated access to /c/:slug/calendario and redirects to /c/:slug', async () => {
    configure(new MockCampaignApi(), false);
    const harness = await RouterTestingHarness.create('/c/aviento/calendario');
    expect(await settle(harness, 'app-landing-page')).not.toBeNull();
    expect(TestBed.inject(Router).url).toBe('/c/aviento');
  });

  it('redirects a non-live campaign to the landing page', async () => {
    configure(new DraftCampaignApi());
    // Input uses the mock's fixture slug (the only campaign the mock knows);
    // the landing redirect itself is driven by the configured environment slug.
    const harness = await RouterTestingHarness.create('/c/aviento/calendario');
    expect(await settle(harness, 'app-landing-page')).not.toBeNull();
    expect(TestBed.inject(Router).url).toBe(`/c/${slug}`);
  });

  it('falls back to the public campaign for unknown URLs, never login', async () => {
    configure();
    await RouterTestingHarness.create('/ruta-que-no-existe');
    expect(TestBed.inject(Router).url).toBe(`/c/${slug}`);
  });
});
