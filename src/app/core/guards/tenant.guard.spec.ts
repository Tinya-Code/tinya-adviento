import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { tenantGuard } from './tenant.guard';

describe('tenantGuard', () => {
  const isAuthenticated = signal(false);
  const role = signal('');
  const user = signal<Record<string, unknown> | null>(null);

  beforeEach(() => {
    isAuthenticated.set(false);
    role.set('');
    user.set(null);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: isAuthenticated.asReadonly(),
            role: role.asReadonly(),
            user: user.asReadonly(),
          },
        },
      ],
    });
  });

  function runGuard(tenantParam?: string) {
    const route = {
      paramMap: {
        get: (key: string) => (key === 'tenantId' ? (tenantParam ?? null) : null),
      },
    } as unknown as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;
    return TestBed.runInInjectionContext(() => tenantGuard(route, state));
  }

  it('allows superadmin regardless of tenantId', () => {
    isAuthenticated.set(true);
    role.set('superadmin');
    user.set({ id: 'u1', role: 'superadmin' });
    expect(runGuard('other-tenant')).toBe(true);
  });

  it('allows admin when user has a matching tenantId', () => {
    isAuthenticated.set(true);
    role.set('admin');
    user.set({ id: 'u2', role: 'admin', tenantId: 't-1' });
    expect(runGuard()).toBe(true);
    expect(runGuard('t-1')).toBe(true);
  });

  it('redirects to the landing when tenantId is missing or mismatched', () => {
    const router = TestBed.inject(Router);
    isAuthenticated.set(true);
    role.set('admin');

    user.set({ id: 'u2', role: 'admin' });
    const missing = runGuard();
    expect(missing instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(missing as UrlTree)).toBe('/');

    user.set({ id: 'u2', role: 'admin', tenantId: 't-1' });
    const mismatch = runGuard('t-2');
    expect(mismatch instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(mismatch as UrlTree)).toBe('/');
  });

  // multi-tenant-links S8: a mismatched admin goes back to ITS OWN business
  // (slug carried by the session), not to a default landing.
  it('redirects to the session business when the tenant mismatches (S8)', () => {
    const router = TestBed.inject(Router);
    isAuthenticated.set(true);
    role.set('admin');
    user.set({ id: 'u2', role: 'admin', tenantId: 't-1', campaignSlug: 'aviento' });

    const mismatch = runGuard('t-2');
    expect(mismatch instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(mismatch as UrlTree)).toBe('/c/aviento');
  });
});
