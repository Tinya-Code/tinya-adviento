import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { rolesGuard } from './roles.guard';
import { environment } from '../../../environments/environment';

describe('rolesGuard', () => {
  const isAuthenticated = signal(false);
  const role = signal('');

  beforeEach(() => {
    isAuthenticated.set(false);
    role.set('');

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: isAuthenticated.asReadonly(),
            role: role.asReadonly(),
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

  it('redirects to the public campaign when unauthenticated', () => {
    isAuthenticated.set(false);
    role.set('admin');
    const result = runGuard(['admin', 'superadmin']);
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe(`/c/${environment.campaignSlug}`);
  });

  it('redirects to the public campaign when role is not allowed', () => {
    isAuthenticated.set(true);
    role.set('usuario');
    const result = runGuard(['admin', 'superadmin']);
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe(`/c/${environment.campaignSlug}`);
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
