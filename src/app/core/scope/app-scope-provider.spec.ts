import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { API_URL, AuthService, ScopeOption, ScopePage } from '@tinya-code/gas-admin-ui';
import { AppScopeProvider } from './app-scope-provider';

describe('AppScopeProvider (S3)', () => {
  let provider: AppScopeProvider;
  let httpMock: HttpTestingController;

  function setup() {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_URL, useValue: '/api' },
      ],
    });
    provider = TestBed.inject(AppScopeProvider);
    httpMock = TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    sessionStorage.clear();
  });

  it('list() calls GET /super/tenants with search/limit/cursor and maps to ScopePage', async () => {
    setup();
    const promise = provider.list('café', { limit: 10, cursor: 't_2' });

    const req = httpMock.expectOne((r: unknown) => {
      const url = (r as { url: string }).url;
      return url.startsWith('/api/super/tenants');
    });
    expect(req.request.params.get('search')).toBe('café');
    expect(req.request.params.get('limit')).toBe('10');
    expect(req.request.params.get('cursor')).toBe('t_2');
    // Forma real de `GET /super/tenants`: sobre `{ data, meta:{ total, nextCursor } }`
    // (S7). El adaptador mapea `data` a `ScopeOption[]` y expone `meta.nextCursor`.
    req.flush({
      data: [{ id: 't_3', name: 'Café del Centro', status: 'active', createdAt: '2026-01-01' }],
      meta: { total: 2, nextCursor: 't_3' },
    });

    const page = await promise;
    expect(page).toEqual({
      items: [{ id: 't_3', label: 'Café del Centro' }],
      nextCursor: 't_3',
    } as ScopePage);
  });

  it('list() maps TenantRecord.name to ScopeOption.label (switcher contract)', async () => {
    setup();
    const promise = provider.list('', { limit: 50 });

    const req = httpMock.expectOne((r: unknown) => {
      const url = (r as { url: string }).url;
      return url.startsWith('/api/super/tenants');
    });
    req.flush({
      data: [
        { id: 't_1', name: 'Café Sol', status: 'active', createdAt: '2026-01-01' },
        { id: 't_2', name: '  ', status: 'active', createdAt: '2026-01-01' },
      ],
      meta: { total: 2, nextCursor: null },
    });

    const page = await promise;
    // `monogram()` del switcher hace `option.label.split(...)`: un `label`
    // undefined reventaba al cambiar de tenant. Nombre vacío → fallback al id.
    expect(page.items).toEqual([
      { id: 't_1', label: 'Café Sol' },
      { id: 't_2', label: 't_2' },
    ] as ScopeOption[]);
    for (const option of page.items) {
      expect(typeof option.label).toBe('string');
      expect(option.label.split(/\s+/)[0]).toBeTruthy();
    }
  });

  it('list() sends Authorization: Bearer with the session token (R3-SCOPE-BEARER)', async () => {
    sessionStorage.setItem('admin.session.token', 'tok-abc');
    setup();
    const promise = provider.list('', { limit: 10 });

    const req = httpMock.expectOne((r: unknown) => {
      const url = (r as { url: string }).url;
      return url.startsWith('/api/super/tenants');
    });
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok-abc');
    req.flush({ data: [], meta: { total: 0, nextCursor: null } });

    await promise;
  });

  it('list() without params sends no search/limit/cursor', async () => {
    setup();
    const promise = provider.list('', { limit: 50 });

    const req = httpMock.expectOne((r: unknown) => {
      const url = (r as { url: string }).url;
      return url.startsWith('/api/super/tenants');
    });
    expect(req.request.params.get('search')).toBeNull();
    expect(req.request.params.get('limit')).toBe('50');
    expect(req.request.params.get('cursor')).toBeNull();
    req.flush({ data: [], meta: { total: 0, nextCursor: null } });

    const page = await promise;
    expect(page).toEqual({ items: [], nextCursor: undefined });
  });

  it('active() returns null when nothing selected', () => {
    setup();
    expect(provider.active()).toBeNull();
  });

  it('select() persists in sessionStorage and active() returns it', () => {
    setup();
    provider.select('t_1');
    expect(sessionStorage.getItem('gas.admin.activeTenantId')).toBe('t_1');
    expect(provider.active()?.id).toBe('t_1');
  });

  it('active() returns the cached option with label after list()', async () => {
    setup();
    const promise = provider.list('', { limit: 50 });

    const req = httpMock.expectOne((r: unknown) => {
      const url = (r as { url: string }).url;
      return url.startsWith('/api/super/tenants');
    });
    req.flush({
      data: [{ id: 't_1', name: 'Café Sol', status: 'active', createdAt: '2026-01-01' }],
      meta: { total: 1, nextCursor: null },
    });
    await promise;

    provider.select('t_1');
    expect(provider.active()).toEqual({
      id: 't_1',
      label: 'Café Sol',
    } as ScopeOption);
  });

  it('select(null) clears sessionStorage and active() returns null', () => {
    setup();
    sessionStorage.setItem('gas.admin.activeTenantId', 't_1');
    provider.select(null);
    expect(sessionStorage.getItem('gas.admin.activeTenantId')).toBeNull();
    expect(provider.active()).toBeNull();
  });

  it('clears persisted tenant selection when the session ends', () => {
    sessionStorage.setItem('admin.session.token', 'tok-abc');
    sessionStorage.setItem('gas.admin.activeTenantId', 't_1');
    setup();
    expect(provider.active()?.id).toBe('t_1');

    const auth = TestBed.inject(AuthService);
    (auth as unknown as { clear: () => void }).clear();
    TestBed.flushEffects();

    expect(provider.active()).toBeNull();
    expect(sessionStorage.getItem('gas.admin.activeTenantId')).toBeNull();
  });
});

/**
 * A normal admin (business owner) cannot use the switcher: `GET
 * /super/tenants` is superadmin-only, so without a fixed scope every
 * `scope: 'tenant'` request fails loud in `withScopeAttach`. The owner's
 * scope IS their session tenant (tenant-scoping S6).
 */
describe('AppScopeProvider (normal admin = own tenant)', () => {
  let provider: AppScopeProvider;
  let httpMock: HttpTestingController;

  function setupWithSession(user: Record<string, unknown> | null) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_URL, useValue: '/api' },
        {
          provide: AuthService,
          useValue: {
            role: () => (user?.['role'] ?? 'usuario'),
            user: () => user,
            token: () => 'tok-abc',
            isAuthenticated: () => user !== null,
          },
        },
      ],
    });
    provider = TestBed.inject(AppScopeProvider);
    httpMock = TestBed.inject(HttpTestingController);
  }

  const OWNER = { id: 'a1', name: 'Dueño', role: 'admin', tenantId: 't_own' };

  afterEach(() => {
    sessionStorage.clear();
  });

  it('list() returns the own tenant as the only option without calling /super/tenants', async () => {
    setupWithSession(OWNER);

    const page = await provider.list('', { limit: 50 });

    expect(page.items).toEqual([{ id: 't_own', label: 't_own' }]);
    httpMock.expectNone((r: unknown) =>
      (r as { url: string }).url.startsWith('/api/super/tenants'),
    );
  });

  it('active() returns the own tenant even with a stale foreign selection', () => {
    sessionStorage.setItem('gas.admin.activeTenantId', 't_other');
    setupWithSession(OWNER);

    expect(provider.active()).toEqual({ id: 't_own', label: 't_own' });
  });

  it('labels the owner option with the business NAME from the session (S8)', async () => {
    setupWithSession({ ...OWNER, tenantName: 'Café Sol' });

    const page = await provider.list('', { limit: 50 });

    // S8: the switcher must show the business name, not the raw tenant id.
    expect(page.items).toEqual([{ id: 't_own', label: 'Café Sol' }]);
    expect(provider.active()).toEqual({ id: 't_own', label: 'Café Sol' });
    httpMock.expectNone((r: unknown) =>
      (r as { url: string }).url.startsWith('/api/super/tenants'),
    );
  });

  it('falls back to the tenant id when the session has no business name (pre-existing admin)', async () => {
    setupWithSession(OWNER);

    expect(provider.active()).toEqual({ id: 't_own', label: 't_own' });
  });

  it('trims a blank tenantName down to the id fallback', async () => {
    setupWithSession({ ...OWNER, tenantName: '   ' });

    expect(provider.active()).toEqual({ id: 't_own', label: 't_own' });
  });

  it('select() cannot move a normal admin off their own tenant', () => {
    setupWithSession(OWNER);

    provider.select('t_other');

    expect(provider.active()).toEqual({ id: 't_own', label: 't_own' });
    expect(sessionStorage.getItem('gas.admin.activeTenantId')).toBeNull();
  });

  it('falls back to the switcher flow when the session has no tenant (superadmin)', async () => {
    setupWithSession({ id: 's1', name: 'Super', role: 'superadmin' });

    const promise = provider.list('', { limit: 50 });
    const req = httpMock.expectOne((r: unknown) =>
      (r as { url: string }).url.startsWith('/api/super/tenants'),
    );
    req.flush({ data: [{ id: 't_1', name: 'Café' }], meta: { total: 1, nextCursor: null } });

    const page = await promise;
    expect(page.items).toEqual([{ id: 't_1', label: 'Café' }]);
  });
});
