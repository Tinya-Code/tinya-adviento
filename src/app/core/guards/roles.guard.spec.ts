import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { rolesGuard } from './roles.guard';

describe('rolesGuard', () => {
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

  function runGuard(allowedRoles?: readonly string[], dataRoles?: readonly string[]) {
    const route = { data: dataRoles ? { roles: dataRoles } : {} } as unknown as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;
    return TestBed.runInInjectionContext(() => rolesGuard(allowedRoles)(route, state));
  }

  it('allows access when authenticated user has an allowed role', () => {
    isAuthenticated.set(true);
    role.set('admin');
    expect(runGuard(['admin', 'superadmin'])).toBe(true);

    role.set('superadmin');
    expect(runGuard(['admin', 'superadmin'])).toBe(true);
  });

  it('redirects to the landing when unauthenticated', () => {
    isAuthenticated.set(false);
    role.set('admin');
    const result = runGuard(['admin', 'superadmin']);
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/');
  });

  it('redirects to the landing when role is not allowed', () => {
    isAuthenticated.set(true);
    role.set('usuario');
    const result = runGuard(['admin', 'superadmin']);
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/');
  });

  // multi-tenant-links S8: an authenticated user denied a route goes back to
  // ITS OWN business (slug from the session), falling back to `/` without one.
  it('redirects to the session business when role is denied and the session has a slug (S8)', () => {
    isAuthenticated.set(true);
    role.set('usuario');
    user.set({ id: 'u1', role: 'usuario', campaignSlug: 'aviento' });
    const result = runGuard(['admin', 'superadmin']);
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/c/aviento');
  });

  it('falls back to route.data.roles when called without arguments', () => {
    isAuthenticated.set(true);
    role.set('superadmin');
    expect(runGuard(undefined, ['superadmin'])).toBe(true);

    role.set('admin');
    const result = runGuard(undefined, ['superadmin']);
    expect(result instanceof UrlTree).toBe(true);
  });
});
