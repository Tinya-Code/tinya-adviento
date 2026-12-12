import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { routes } from '../../app.routes';
import { AuthOrchestratorService } from '../../core/orchestrators/auth-orchestrator.service';
import { CampaignStore } from '../../core/state/campaign.store';
import { CalendarStore } from '../../core/state/calendar.store';
import { CAMPAIGN_API, COUPON_API } from '../../core/tokens';
import { MockCampaignApi } from '../../data/mocks/mock-campaign-api';
import { MockCouponApi } from '../../data/mocks/mock-coupon-api';
import { AlreadyRedeemedError } from '../../domain/contracts';
import { ModalService } from './overlays/modal';
import { CouponTicketComponent } from './shared/ui/cards/coupon-ticket';
import { ContentRendererComponent } from './shared/ui/content-renderer';

/**
 * Fase 3 seam: the parent-owned wiring the parallel writers could not test
 * together — routes, nav/home buttons, the `dia` pass-through to the coupon
 * content, and the PLAN-FASES acceptance flow against the real mock API.
 */
describe('Fase 3 seam', () => {
  const configure = () =>
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        CampaignStore,
        CalendarStore,
        { provide: CAMPAIGN_API, useFactory: () => new MockCampaignApi() },
        { provide: COUPON_API, useFactory: () => new MockCouponApi() },
        {
          provide: AuthOrchestratorService,
          useValue: {
            useMocks: () => true,
            isAuthenticated: () => true,
            role: () => 'usuario',
            user: () => ({ id: 'u1', role: 'usuario' }),
          },
        },
      ],
    });

  /**
   * Bounded poll over the harness root: the campaign arrives through an async
   * `resource()`, so the loaded chrome never exists on the first tick.
   */
  const settle = async (harness: RouterTestingHarness, selector: string) => {
    const root = harness.fixture.nativeElement as HTMLElement;
    for (let i = 0; i < 60 && !root.querySelector(selector); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      harness.detectChanges();
    }
    harness.detectChanges();
    return root.querySelector(selector);
  };

  it('calendar actions links to "Mis cupones" without prototype buttons', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/c/aviento/calendario');
    const actions = await settle(harness, 'app-calendar-actions');
    expect(actions).not.toBeNull();

    const root = harness.fixture.nativeElement as HTMLElement;
    const cupones = [...root.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Mis cupones'),
    );
    expect(cupones?.getAttribute('href')).toBe('/c/aviento/cupones');

    const text = actions!.textContent ?? '';
    expect(text).not.toContain('Calculadora');
    expect(text).not.toContain('Ver bienvenida');
    expect(text).not.toContain('Configurar');
    expect(text).not.toContain('Modo caja');
  });

  it('landing exposes "Abrir mi calendario" button that opens client phone modal', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/c/aviento');
    const landing = await settle(harness, 'app-landing-page');
    expect(landing).not.toBeNull();

    const cta = [...landing!.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Abrir mi calendario'),
    );
    expect(cta).toBeDefined();
    cta!.click();
    harness.detectChanges();
    expect(landing!.querySelector('app-client-login-modal dialog[open]')).not.toBeNull();

    const loginBtn = [...landing!.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ingresar'),
    );
    expect(loginBtn).toBeDefined();
  });

  it('renders the wallet inside the public shell at /c/:slug/cupones', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/c/aviento/cupones');
    expect(await settle(harness, 'app-wallet')).not.toBeNull();
  });

  it('renders the coupon validation view at /v/:code', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/v/EN-01-XXXX-XXXXX');
    expect(await settle(harness, 'app-coupon-view')).not.toBeNull();
  });

  it('acceptance: an issued code renders, redemption stamps it, a second redeem fails', async () => {
    configure();
    const api = TestBed.inject(COUPON_API);

    const issued = await api.issue('mock-campaign', 1);
    expect(issued.code).toMatch(/^EN-01-/);

    const fixture = TestBed.createComponent(CouponTicketComponent);
    fixture.componentRef.setInput('coupon', issued);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain(issued.code);
    expect(el.querySelector('.sello')?.hasAttribute('hidden')).toBe(true);

    const redeemed = await api.redeem(issued.code);
    expect(redeemed.status).toBe('redeemed');
    fixture.componentRef.setInput('coupon', redeemed);
    fixture.detectChanges();
    expect(el.querySelector('.sello')?.hasAttribute('hidden')).toBe(false);
    expect(el.textContent).toContain('CANJEADO');

    await expect(api.redeem(issued.code)).rejects.toBeInstanceOf(AlreadyRedeemedError);
  });

  it('opening a coupon day renders the issued ticket (renderer passes the day)', async () => {
    configure();
    const store = TestBed.inject(CampaignStore);
    await store.load('aviento');

    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 1);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-coupon-ticket')).not.toBeNull();
    expect(el.textContent).toContain('EN-01-');
  });
});
