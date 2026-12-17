import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
  type CanActivateFn,
} from '@angular/router';
import {
  API_URL,
  AuthService,
  SESSION_TOKEN_KEY,
  SESSION_USER_KEY,
  apiErrorInterceptor,
  provideGasAdmin,
} from '@tinya-code/gas-admin-ui';

import { environment } from '../../../environments/environment';
import { mockAdminInterceptor } from '../../data/mocks/mock-admin-http.interceptor';
import {
  MOCK_AUTH_USERS,
  type MockRole,
  type MockUserRecord,
} from '../../data/mocks/mock-auth.seed';
import { authSchema } from '../../schemas/auth.schema';
import { schemas } from '../../schemas/registry';
import { LoadingScreenService } from '../../features/public/services/loading-screen.service';
import { publicAuthGuard } from '../guards/public-auth.guard';
import { rolesGuard } from '../guards/roles.guard';
import { sessionAuthGuard } from '../guards/session-auth.guard';
import { tenantGuard } from '../guards/tenant.guard';
import { CampaignStore } from '../state/campaign.store';
import { AuthOrchestratorService } from './auth-orchestrator.service';

/**
 * T1 of `odd/tasks/unify-auth.md`: pin the unified auth contract (S1 + S3)
 * before the implementation moves. The package's `AuthService` must be the
 * single source of truth, storage must have exactly one writer, and the four
 * guards must keep their decisions.
 *
 * RED is expected while `MockAuthService`/`RestAuthService` still exist: the
 * orchestrator authenticates, but the package service never sees the session.
 *
 * The HTTP pipeline mirrors `app.config.ts` (and `mock-admin-http.spec.ts`):
 * `apiErrorInterceptor` first, `mockAdminInterceptor` after it, `driver: 'rest'`
 * — so every auth call the unified orchestrator issues is answered in-app.
 */
describe('AuthOrchestratorService (single auth implementation)', () => {
  let originalFirebaseApiKey: string;
  let originalUseMocks: boolean;

  beforeEach(() => {
    originalFirebaseApiKey = environment.firebase.apiKey;
    originalUseMocks = environment.useMocks;
    environment.firebase.apiKey = '';
    environment.useMocks = true;
    sessionStorage.clear();
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor, mockAdminInterceptor])),
        provideGasAdmin({ schemas, auth: authSchema, driver: 'rest' }),
        provideRouter([]),
        // Registered after provideGasAdmin(): it also calls provideHttpClient(),
        // and a later registration would otherwise override the testing backend.
        provideHttpClientTesting(),
        { provide: API_URL, useValue: environment.apiUrl },
        // The orchestrator owns the post-login loading screen (S4); stub it so
        // this unit spec does not drag in CampaignStore/CAMPAIGN_API.
        { provide: LoadingScreenService, useValue: { show: vi.fn() } },
        // publicAuthGuard (adviento-config-cleanup S8) reads the campaign
        // tenant for its comparison; stub the store so this unit spec keeps
        // the same isolation from CAMPAIGN_API.
        {
          provide: CampaignStore,
          useValue: {
            campaign: () => null,
            ensureLoaded: vi.fn(async () => {}),
          },
        },
      ],
    });
  });

  afterEach(() => {
    environment.firebase.apiKey = originalFirebaseApiKey;
    environment.useMocks = originalUseMocks;
    // No request may escape to a real backend: the mock layer answers them all.
    TestBed.inject(HttpTestingController).verify();
  });

  function userByRole(role: MockRole): MockUserRecord {
    const found = MOCK_AUTH_USERS.find((u) => u.role === role);
    if (!found) throw new Error(`No seed user for role ${role}`);
    return found;
  }

  function runGuard(guard: CanActivateFn, route?: ActivatedRouteSnapshot) {
    return TestBed.runInInjectionContext(() =>
      guard(route ?? ({} as ActivatedRouteSnapshot), {} as RouterStateSnapshot),
    );
  }

  function slugRoute(slug: string): ActivatedRouteSnapshot {
    return {
      paramMap: { get: (key: string) => (key === 'slug' ? slug : null) },
      parent: null,
    } as unknown as ActivatedRouteSnapshot;
  }

  function tenantRoute(tenantId: string | null): ActivatedRouteSnapshot {
    return {
      paramMap: { get: (key: string) => (key === 'tenantId' ? tenantId : null) },
    } as unknown as ActivatedRouteSnapshot;
  }

  it('authenticates every mock role through the package AuthService', async () => {
    const orchestrator = TestBed.inject(AuthOrchestratorService);
    const auth = TestBed.inject(AuthService);
    orchestrator.useMocks.set(true);

    for (const seed of MOCK_AUTH_USERS) {
      // S8: a suspended account is rejected at login (API identity-resolution
      // parity) — the seed carries one so the rejection path stays covered.
      if (seed.status === 'suspended') {
        await expect(orchestrator.login(seed.email, seed.password)).rejects.toThrow();
        expect(auth.isAuthenticated()).toBe(false);
        continue;
      }

      const user = await orchestrator.login(seed.email, seed.password);
      expect(user.role).toBe(seed.role);

      // S1: the package AuthService holds the session (single implementation).
      expect(auth.isAuthenticated()).toBe(true);
      expect(auth.user()?.email).toBe(seed.email);
      expect(auth.role()).toBe(seed.role);

      // S1: exactly one writer — storage mirrors the AuthService state.
      expect(sessionStorage.getItem(SESSION_TOKEN_KEY)).toBe(auth.token());
      const storedUser = JSON.parse(sessionStorage.getItem(SESSION_USER_KEY) ?? 'null');
      expect(storedUser?.email).toBe(seed.email);

      // The orchestrator reads the same session, not a second one.
      expect(orchestrator.isAuthenticated()).toBe(auth.isAuthenticated());
      expect(orchestrator.role()).toBe(auth.role());

      await orchestrator.logout();
      expect(auth.isAuthenticated()).toBe(false);
      expect(sessionStorage.getItem(SESSION_TOKEN_KEY)).toBeNull();
      expect(sessionStorage.getItem(SESSION_USER_KEY)).toBeNull();
    }
  });

  it('shares one session state with the package AuthService', async () => {
    const orchestrator = TestBed.inject(AuthOrchestratorService);
    const auth = TestBed.inject(AuthService);
    orchestrator.useMocks.set(true);
    const admin = userByRole('admin');

    await orchestrator.login(admin.email, admin.password);

    expect(orchestrator.isAuthenticated()).toBe(auth.isAuthenticated());
    expect(orchestrator.role()).toBe(auth.role());
    expect(orchestrator.user()).toEqual(auth.user());

    await orchestrator.logout();

    expect(orchestrator.isAuthenticated()).toBe(auth.isAuthenticated());
    expect(orchestrator.role()).toBe(auth.role());
    expect(orchestrator.user()).toEqual(auth.user());
  });

  it('lets the four guards decide from the unified session (S3)', async () => {
    const orchestrator = TestBed.inject(AuthOrchestratorService);
    const router = TestBed.inject(Router);
    orchestrator.useMocks.set(true);

    // No session: both session guards redirect to the landing at `/`
    // (multi-tenant-links S1: no default business).
    const deniedSession = runGuard(sessionAuthGuard) as UrlTree;
    expect(deniedSession instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(deniedSession)).toBe('/');

    // S9: publicAuthGuard is async (confirms session_token via /auth/me in
    // real mode; mock mode resolves locally) — await its decision.
    const deniedPublic = (await runGuard(
      publicAuthGuard,
      slugRoute('aviento'),
    )) as UrlTree;
    expect(deniedPublic instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(deniedPublic)).toBe('/c/aviento');

    // Admin session: session + public guards allow, roles/tenant decide by role.
    const admin = userByRole('admin');
    await orchestrator.login(admin.email, admin.password);

    expect(runGuard(sessionAuthGuard)).toBe(true);
    expect(await runGuard(publicAuthGuard, slugRoute('aviento'))).toBe(true);
    expect(runGuard(rolesGuard(['admin', 'superadmin']))).toBe(true);

    const deniedRole = runGuard(rolesGuard(['superadmin'])) as UrlTree;
    expect(deniedRole instanceof UrlTree).toBe(true);
    // multi-tenant-links S8: the admin session carries campaignSlug, so the
    // denial returns to ITS OWN business, not to a default landing.
    expect(router.serializeUrl(deniedRole)).toBe('/c/aviento');

    expect(runGuard(tenantGuard, tenantRoute(admin.tenantId))).toBe(true);
    const deniedTenant = runGuard(tenantGuard, tenantRoute('other-tenant')) as UrlTree;
    expect(deniedTenant instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(deniedTenant)).toBe('/c/aviento');

    // `usuario` never enters admin routes.
    await orchestrator.logout();
    const customer = userByRole('usuario');
    await orchestrator.login(customer.email, customer.password);
    const deniedCustomer = runGuard(rolesGuard(['admin', 'superadmin'])) as UrlTree;
    expect(deniedCustomer instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(deniedCustomer)).toBe('/');

    // Superadmin is exempt from the tenant binding.
    await orchestrator.logout();
    const superadmin = userByRole('superadmin');
    await orchestrator.login(superadmin.email, superadmin.password);
    expect(runGuard(rolesGuard(['admin', 'superadmin']))).toBe(true);
    expect(runGuard(tenantGuard, tenantRoute('other-tenant'))).toBe(true);
  });

  it('routes each role after login through navigateAfterLogin (S4)', async () => {
    const orchestrator = TestBed.inject(AuthOrchestratorService);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const loading = TestBed.inject(LoadingScreenService);
    const showSpy = vi.spyOn(loading, 'show');

    await orchestrator.navigateAfterLogin({ role: 'superadmin' }, 'aviento');
    expect(navigateSpy).toHaveBeenCalledWith(['/super/tenants']);
    expect(showSpy).not.toHaveBeenCalled();

    await orchestrator.navigateAfterLogin({ role: 'admin' }, 'aviento');
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/dashboard']);
    expect(showSpy).not.toHaveBeenCalled();

    await orchestrator.navigateAfterLogin({ role: 'usuario' }, 'aviento');
    expect(showSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/c', 'aviento', 'calendario']);

    // No user payload → falls back to the session's own role.
    const admin = userByRole('admin');
    await orchestrator.login(admin.email, admin.password);
    await orchestrator.navigateAfterLogin(null);
    expect(navigateSpy).toHaveBeenLastCalledWith(['/admin/dashboard']);
  });
});
