import { HttpClient, HttpParams } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { API_URL } from '@tinya-code/gas-admin-ui';

import { tenantScopeInterceptor } from './tenant-scope.interceptor';
import { TenantContext } from './tenant-context.service';

const API = 'http://localhost:3000/api/v1';

describe('tenantScopeInterceptor (S2)', () => {
  let http: HttpClient;
  let testing: HttpTestingController;
  let tenant: TenantContext;

  beforeEach(() => {
    TestBed.resetTestingModule();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([tenantScopeInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        TenantContext,
      ],
    });
    http = TestBed.inject(HttpClient);
    testing = TestBed.inject(HttpTestingController);
    tenant = TestBed.inject(TenantContext);
  });

  afterEach(() => {
    testing.verify();
    sessionStorage.clear();
  });

  it('adds tenantId only for scoped endpoints and only with an active tenant', () => {
    tenant.set('tenant-1');

    http.get(`${API}/admin/campaigns/current/days`).subscribe();
    const scoped = testing.expectOne((req) => req.params.get('tenantId') === 'tenant-1');
    scoped.flush({ items: [] });

    // A non-scoped superadmin endpoint is left untouched.
    http.get(`${API}/super/tenants`).subscribe();
    const unscoped = testing.expectOne(
      (req) => req.url === `${API}/super/tenants` && !req.params.has('tenantId'),
    );
    unscoped.flush({ items: [] });
  });

  it('does not scope requests without an active tenant', () => {
    expect(tenant.activeId()).toBeNull();

    http.get(`${API}/admin/campaigns/current/days`).subscribe();
    const req = testing.expectOne(
      (req) => req.url === `${API}/admin/campaigns/current/days` && !req.params.has('tenantId'),
    );
    req.flush({ items: [] });
  });

  it('preserves existing query params when adding tenantId', () => {
    tenant.set('tenant-1');

    http
      .get(`${API}/admin/campaigns/current/coupons`, { params: new HttpParams().set('page', '2') })
      .subscribe();
    const req = testing.expectOne((req) =>
      req.params.get('tenantId') === 'tenant-1' && req.params.get('page') === '2',
    );
    req.flush({ items: [] });
  });

  it('does not scope the superadmin selector data source or admin views', () => {
    tenant.set('tenant-1');

    http.get(`${API}/super/tenants`).subscribe();
    const tenantsReq = testing.expectOne((req) => req.url === `${API}/super/tenants`);
    tenantsReq.flush({ items: [] });

    http.get(`${API}/super/admins`).subscribe();
    const adminsReq = testing.expectOne((req) => req.url === `${API}/super/admins`);
    adminsReq.flush({ items: [] });

    testing.verify();
  });
});
