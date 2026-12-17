import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { AuthOrchestratorService } from '../../core/orchestrators/auth-orchestrator.service';
import { CampaignStore } from '../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../core/tokens';
import { MockCampaignApi } from '../../data/mocks/mock-campaign-api';
import { LANDING_CONFIG } from '../../data/landing.config';
import { LoadingScreenService } from '../../features/public/services/loading-screen.service';
import { LandingHeaderComponent } from '../../features/public/landing/landing-header/landing-header';
import { LandingPageComponent } from './landing-page';
import { LoginModalComponent } from '../../features/public/landing/login-modal/login-modal';

/** ActivatedRoute stub carrying a business slug (multi-tenant-links S2). */
const routeWithSlug = (slug: string) => ({
  paramMap: of(convertToParamMap({ slug })),
  snapshot: { paramMap: convertToParamMap({ slug }) },
});

describe('Landing & LoginModal (Fase B)', () => {
  it('LandingHeaderComponent renders logo and emits loginClick on Ingresar', () => {
    TestBed.configureTestingModule({
      imports: [LandingHeaderComponent],
    });
    const fixture = TestBed.createComponent(LandingHeaderComponent);
    fixture.componentRef.setInput('logo', '✂️');
    fixture.componentRef.setInput('brandName', 'Estilo Norte');
    fixture.detectChanges();

    const emitted = vi.fn();
    fixture.componentInstance.loginClick.subscribe(emitted);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('✂️');
    expect(el.textContent).toContain('Estilo Norte');

    const btn = el.querySelector('button')!;
    expect(btn.textContent).toContain('Ingresar');
    btn.click();
    expect(emitted).toHaveBeenCalledTimes(1);
  });

  it('renders from its own local config, without injecting the campaign store', async () => {
    // No CampaignStore / CAMPAIGN_API provider on purpose: the landing must
    // not depend on the API config for its content (S2).
    TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        // The login modal's intro service belongs to the login flow, not to
        // the landing content; mocked so no campaign store is ever created.
        { provide: LoadingScreenService, useValue: { show: vi.fn() } },
        {
          provide: AuthOrchestratorService,
          useValue: {
            useMocks: signal(true).asReadonly(),
            role: signal('').asReadonly(),
            login: vi.fn(),
            loginWithGoogle: vi.fn(),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain(LANDING_CONFIG.pagina.titulo);
    expect(el.textContent).toContain(LANDING_CONFIG.negocio.logo);
    expect(el.textContent).toContain(LANDING_CONFIG.negocio.nombre);
    expect(el.textContent).toContain('Del 1 de diciembre al 24 de diciembre');
  });

  it('LandingPageComponent renders #vista-inicio and opens LoginModal on Ingresar', async () => {
    TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        // multi-tenant-links S1: the CTA needs a business slug from the route.
        { provide: ActivatedRoute, useValue: routeWithSlug('aviento') },
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        CampaignStore,
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
        {
          provide: AuthOrchestratorService,
          useValue: {
            useMocks: signal(true).asReadonly(),
            role: signal('').asReadonly(),
            login: vi.fn(),
            loginWithGoogle: vi.fn(),
          },
        },
      ],
    });

    await TestBed.compileComponents();

    const fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#vista-inicio')).not.toBeNull();
    expect(el.querySelector('app-landing-header')).not.toBeNull();
    expect(el.querySelectorAll('app-ui-step-card').length).toBe(3);
    expect(el.querySelector('app-campaign-header')).toBeNull();
    expect(el.querySelector('app-public-nav')).toBeNull();
    expect(el.querySelector('app-house-footer')).toBeNull();

    expect(fixture.componentInstance.loginOpen()).toBe(false);
    expect(el.querySelector('app-login-modal dialog')).toBeNull();
    const loginBtn = el.querySelector('app-landing-header button') as HTMLButtonElement;
    loginBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.loginOpen()).toBe(true);
    const backdrop = el.querySelector('app-login-modal .fixed.inset-0');
    expect(backdrop).not.toBeNull();
    expect(el.querySelector('app-login-modal dialog[open]')).not.toBeNull();

    // Closing and clicking "🎁 Abrir mi calendario" opens the client phone modal.
    fixture.componentInstance.loginOpen.set(false);
    fixture.detectChanges();
    const ctaBtn = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Abrir mi calendario'),
    ) as HTMLButtonElement;
    expect(ctaBtn).toBeDefined();
    ctaBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.clientLoginOpen()).toBe(true);
    expect(el.querySelector('app-client-login-modal dialog[open]')).not.toBeNull();
  });

  it('shows the client CTA when the route carries a business slug (S1)', async () => {
    TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        { provide: ActivatedRoute, useValue: routeWithSlug('aviento') },
        {
          provide: AuthOrchestratorService,
          useValue: {
            useMocks: signal(true).asReadonly(),
            role: signal('').asReadonly(),
            login: vi.fn(),
            loginWithGoogle: vi.fn(),
          },
        },
      ],
    });

    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const cta = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Abrir mi calendario'),
    );
    expect(cta).toBeDefined();
    cta!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.clientLoginOpen()).toBe(true);
  });

  it('hides the client CTA when the landing has no business slug (S1)', async () => {
    // `/` renders the landing without a slug: no tenant, no client login.
    TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        {
          provide: AuthOrchestratorService,
          useValue: {
            useMocks: signal(true).asReadonly(),
            role: signal('').asReadonly(),
            login: vi.fn(),
            loginWithGoogle: vi.fn(),
          },
        },
      ],
    });

    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const cta = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Abrir mi calendario'),
    );
    expect(cta).toBeUndefined();
    expect(fixture.componentInstance.clientLoginOpen()).toBe(false);
  });

  describe('LoginModalComponent post-login delegation', () => {
    function setupLogin(loginReturn: { role: string }, useMocks = true) {
      const loginSpy = vi.fn().mockResolvedValue(loginReturn);
      const navigateAfterLoginSpy = vi.fn().mockResolvedValue(true);
      const navigateSpy = vi.fn().mockResolvedValue(true);
      const useMocksSignal = signal(useMocks);

      TestBed.configureTestingModule({
        imports: [LoginModalComponent],
        providers: [
          provideRouter([]),
          {
            provide: AuthOrchestratorService,
            useValue: {
              useMocks: useMocksSignal.asReadonly(),
              role: signal(loginReturn.role).asReadonly(),
              login: loginSpy,
              loginWithGoogle: loginSpy,
              navigateAfterLogin: navigateAfterLoginSpy,
            },
          },
        ],
      });

      const router = TestBed.inject(Router);
      vi.spyOn(router, 'navigate').mockImplementation(navigateSpy);

      const fixture = TestBed.createComponent(LoginModalComponent);
      fixture.componentRef.setInput('open', true);
      fixture.componentRef.setInput('slug', 'aviento');
      fixture.detectChanges();

      return { fixture, loginSpy, navigateAfterLoginSpy, navigateSpy, useMocksSignal };
    }

    it('delegates usuario post-login to the orchestrator with the route slug', async () => {
      const { fixture, loginSpy, navigateAfterLoginSpy, navigateSpy } = setupLogin({
        role: 'usuario',
      });
      const closedSpy = vi.fn();
      fixture.componentInstance.closed.subscribe(closedSpy);

      fixture.componentInstance.email.set('client@example.com');
      fixture.componentInstance.password.set('secret');
      await fixture.componentInstance.onSubmit(new Event('submit'));

      expect(closedSpy).toHaveBeenCalledTimes(1);
      expect(loginSpy).toHaveBeenCalledWith('client@example.com', 'secret');
      // S4 (odd/tasks/unify-auth.md): the role split lives in the orchestrator.
      expect(navigateAfterLoginSpy).toHaveBeenCalledWith({ role: 'usuario' }, 'aviento');
      expect(navigateSpy).not.toHaveBeenCalled();
    });

    it('delegates admin post-login to the orchestrator without navigating itself', async () => {
      const { fixture, navigateAfterLoginSpy, navigateSpy } = setupLogin({ role: 'admin' });
      const closedSpy = vi.fn();
      fixture.componentInstance.closed.subscribe(closedSpy);

      fixture.componentInstance.email.set('admin@example.com');
      fixture.componentInstance.password.set('secret');
      await fixture.componentInstance.onSubmit(new Event('submit'));

      expect(closedSpy).toHaveBeenCalledTimes(1);
      expect(navigateAfterLoginSpy).toHaveBeenCalledWith({ role: 'admin' }, 'aviento');
      expect(navigateSpy).not.toHaveBeenCalled();
    });

    it('delegates superadmin post-login to the orchestrator', async () => {
      const { fixture, navigateAfterLoginSpy, navigateSpy } = setupLogin({ role: 'superadmin' });

      fixture.componentInstance.email.set('super@example.com');
      fixture.componentInstance.password.set('secret');
      await fixture.componentInstance.onSubmit(new Event('submit'));

      expect(navigateAfterLoginSpy).toHaveBeenCalledWith({ role: 'superadmin' }, 'aviento');
      expect(navigateSpy).not.toHaveBeenCalled();
    });

    it('shows validation error when email or password is empty', async () => {
      const { fixture, loginSpy } = setupLogin({ role: 'usuario' });

      await fixture.componentInstance.onSubmit(new Event('submit'));
      fixture.detectChanges();

      expect(loginSpy).not.toHaveBeenCalled();
      expect(fixture.componentInstance.error()).toBe('Ingresa tu correo y contraseña.');
    });

    it('renders all mock users for quick login only when useMocks is true', async () => {
      const { fixture, loginSpy, navigateAfterLoginSpy, navigateSpy } = setupLogin(
        { role: 'admin' },
        true,
      );
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('cliente@tinya.test');
      expect(el.textContent).toContain('admin@tinya.test');
      expect(el.textContent).toContain('super@tinya.test');

      const adminBtn = [...el.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('admin@tinya.test'),
      ) as HTMLButtonElement;
      adminBtn.click();
      await fixture.whenStable();

      expect(loginSpy).toHaveBeenCalledWith('admin@tinya.test', 'Admin2026!');
      expect(navigateAfterLoginSpy).toHaveBeenCalledWith({ role: 'admin' }, 'aviento');
      expect(navigateSpy).not.toHaveBeenCalled();
    });

    it('hides quick-login mock users when useMocks is false', () => {
      const { fixture } = setupLogin({ role: 'usuario' }, false);
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).not.toContain('Acceso rápido (Modo Mock)');
      expect(text).not.toContain('cliente@tinya.test');
    });
  });
});
