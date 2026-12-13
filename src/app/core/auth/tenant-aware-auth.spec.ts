import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { API_URL, AuthService, provideGasAdmin, SESSION_TOKEN_KEY, SESSION_USER_KEY } from '@tinya-code/gas-admin-ui';
import { schemas } from '../../schemas/registry';
import { authSchema } from '../../schemas/auth.schema';

import { TenantAwareAuthService } from './tenant-aware-auth';
import { TenantContext } from '../tenant/tenant-context.service';

const API = 'http://localhost:3000/api/v1';

function loginAs(role: string): void {
  sessionStorage.clear();
  sessionStorage.setItem(SESSION_TOKEN_KEY, 'token-' + role);
  sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify({ id: 'u-' + role, email: role + '@tinya.test', role }));
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideRouter([]),
      { provide: API_URL, useValue: API },
      provideGasAdmin({ schemas, auth: authSchema, driver: 'rest' }),
      { provide: AuthService, useClass: TenantAwareAuthService },
      TenantContext,
    ],
  });
}

describe('TenantAwareAuthService (S2)', () => {
  let auth: TenantAwareAuthService;
  let tenant: TenantContext;

  beforeEach(() => {
    loginAs('superadmin');
    auth = TestBed.inject(AuthService) as TenantAwareAuthService;
    tenant = TestBed.inject(TenantContext);
  });

  afterEach(() => sessionStorage.clear());

  it('blocks a requiresTenant schema for superadmin without a tenant', () => {
    const campaign = schemas.find((s) => s.id === 'campaign');
    expect(auth.role()).toBe('superadmin');
    expect(tenant.activeId()).toBeNull();
    expect(auth.canAccess(campaign!.access ?? {})).toBe(false);
  });

  it('allows a requiresTenant schema for superadmin with an active tenant', () => {
    const campaign = schemas.find((s) => s.id === 'campaign');
    tenant.set('tenant-1');
    expect(tenant.activeId()).toBe('tenant-1');
    expect(auth.canAccess(campaign!.access ?? {})).toBe(true);
  });

  it('is unaffected for a non-superadmin admin (owner views keep working)', () => {
    loginAs('admin');
    auth = TestBed.inject(AuthService) as TenantAwareAuthService;
    const campaign = schemas.find((s) => s.id === 'campaign');
    expect(auth.role()).toBe('admin');
    expect(auth.canAccess(campaign!.access ?? {})).toBe(true);
  });

  it('is unaffected for schemas without requiresTenant (tenants, super-admins visible with no tenant)', () => {
    const tenants = schemas.find((s) => s.id === 'tenants');
    const supers = schemas.find((s) => s.id === 'super-admins');
    expect(auth.canAccess(tenants!.access ?? {})).toBe(true);
    expect(auth.canAccess(supers!.access ?? {})).toBe(true);
  });

  it('clearing the tenant re-blocks requiresTenant schemas', () => {
    const campaign = schemas.find((s) => s.id === 'campaign');
    tenant.set('tenant-1');
    expect(auth.canAccess(campaign!.access ?? {})).toBe(true);
    tenant.clear();
    expect(auth.canAccess(campaign!.access ?? {})).toBe(false);
  });
});
