import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, of, type Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';

import {
  API_URL,
  ApiError,
  apiErrorInterceptor,
  provideGasAdmin,
} from '@tinya-code/gas-admin-ui';

import { campaignEndISO } from '../../domain/campaign-rules';
import type { CalendarConfig } from '../../domain/campaign.types';
import { authSchema } from '../../schemas/auth.schema';
import { schemas } from '../../schemas/registry';
import { environment } from '../../../environments/environment';
import { mockAdminInterceptor } from './mock-admin-http.interceptor';

const API = environment.apiUrl;
const ADMIN_TOKEN = 'mock-jwt-admin-user-admin-1';
const SUPER_TOKEN = 'mock-jwt-superadmin-user-super-1';
const CUSTOMER_TOKEN = 'mock-jwt-usuario-user-cliente-1';

/**
 * Contract tests for the in-app mock HTTP layer of the admin engine
 * (S1–S7 of odd/tasks/admin-mock-http.md). The pipeline under test is the
 * production one: `apiErrorInterceptor` first, `mockAdminInterceptor` after it,
 * exactly as `app.config.ts` registers them when `environment.useMocks`.
 *
 * Every `/admin/**` and `/super/**` call carries the session the real guards
 * require; only the S5 bootstrap tests intentionally omit or falsify it.
 */
describe('Mock admin HTTP layer', () => {
  let http: HttpClient;
  let testing: HttpTestingController;
  let router: Router;

  const asAdmin = { headers: { Authorization: `Bearer ${ADMIN_TOKEN}` } };
  const asSuper = { headers: { Authorization: `Bearer ${SUPER_TOKEN}` } };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor, mockAdminInterceptor])),
        // provideGasAdmin() also calls provideHttpClient(); the testing backend
        // must be registered after it or HttpBackend falls back to FetchBackend.
        provideGasAdmin({ schemas, auth: authSchema, driver: 'rest' }),
        provideRouter([]),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
      ],
    });
    http = TestBed.inject(HttpClient);
    testing = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  /** Resolves with the thrown error instead of failing the assertion. */
  async function catchErr(req: Observable<unknown>): Promise<unknown> {
    return firstValueFrom(req.pipe(catchError((err: unknown) => of(err))));
  }

  async function expectApiError(req: Observable<unknown>): Promise<ApiError> {
    const err = await catchErr(req);
    expect(err).toBeInstanceOf(ApiError);
    return err as ApiError;
  }

  function get<T>(path: string, opts: { headers?: Record<string, string> } = {}): Observable<T> {
    return http.get<T>(`${API}${path}`, opts);
  }

  // ── S1 · coverage: dashboard, campaign, days, coupons, redemptions ──────

  it('serves the dashboard widget keys with AC-4.1 coherent numbers (S7 aggregate envelope)', async () => {
    const body = await firstValueFrom(
      get<{ data: Record<string, number> }>('/admin/dashboard', asAdmin),
    );
    for (const key of ['totalOpens', 'totalRedemptions', 'redeemedToday', 'redemptionRate']) {
      expect(typeof body['data'][key]).toBe('number');
    }
    const expected =
      body['data']['totalOpens'] > 0
        ? Math.round((body['data']['totalRedemptions'] / body['data']['totalOpens']) * 1000) / 10
        : 0;
    expect(body['data']['redemptionRate']).toBe(expected);
  });

  it('serves the campaign as identity + nested config (API CampaignDocument) (S7 singleton envelope)', async () => {
    const body = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    const data = body['data'] as Record<string, unknown>;
    expect(data['id']).toBeTruthy();
    expect(data['slug']).toBe('aviento');
    expect(typeof data['status']).toBe('string');
    const config = data['config'] as Record<string, unknown>;
    expect(typeof config).toBe('object');
    expect(config).not.toBeNull();
    expect(typeof config['calendario']).toBe('object');
    // No flat leakage: config keys live only under `config`.
    expect(data['calendario']).toBeUndefined();
  });

  it('updates the campaign by shallow merge, keeping identity fields (S7 update envelope)', async () => {
    const before = await firstValueFrom(
      get<{ data: Record<string, any> }>('/admin/campaigns/current', asAdmin),
    );
    const config = before['data']['config'] as Record<string, any>;
    config['redes'] = { ...(config['redes'] as object), whatsapp: 'https://wa.me/5411' };

    // Contract branch 1: `{ config }` wrapper (as the real API accepts).
    const updated = await firstValueFrom(
      http.put<Record<string, any>>(`${API}/admin/campaigns/current`, before['data'], asAdmin),
    );
    expect(updated['data']['config']['redes']).toEqual(config['redes']);
    expect(updated['data']['slug']).toBe('aviento');

    // Contract branch 2: direct config body (what the engine's form sends).
    const direct = await firstValueFrom(
      http.put<Record<string, any>>(
        `${API}/admin/campaigns/current`,
        { ...config, pagina: { ...(config['pagina'] as object), titulo: 'Titulo Actualizado' } },
        asAdmin,
      ),
    );
    expect(direct['data']['config']['pagina']['titulo']).toBe('Titulo Actualizado');

    const after = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    const afterConfig = after['data']['config'] as Record<string, any>;
    expect(afterConfig['redes']).toEqual(config['redes']);
    expect(afterConfig['pagina']['titulo']).toBe('Titulo Actualizado');
    expect(after['data']['slug']).toBe('aviento');
  });

  it('rejects PUT bodies with secrets or the simulated clock (AC-4.3) leaving data unchanged', async () => {
    const snapshot = JSON.stringify(
      await firstValueFrom(get<Record<string, unknown>>('/admin/campaigns/current', asAdmin)),
    );

    const errSecret = await expectApiError(
      http.put(`${API}/admin/campaigns/current`, { canje: { secreto: '1234' } }, asAdmin),
    );
    expect(errSecret.status).toBe(400);

    const errPin = await expectApiError(
      http.put(`${API}/admin/campaigns/current`, { canje: { pin: '9999' } }, asAdmin),
    );
    expect(errPin.status).toBe(400);

    const errSim = await expectApiError(
      http.put(`${API}/admin/campaigns/current`, { fechaSimulada: '2026-12-24' }, asAdmin),
    );
    expect(errSim.status).toBe(400);

    const errModo = await expectApiError(
      http.put(`${API}/admin/campaigns/current`, { modo: 'simulado' }, asAdmin),
    );
    expect(errModo.status).toBe(400);

    const after = JSON.stringify(
      await firstValueFrom(get<Record<string, unknown>>('/admin/campaigns/current', asAdmin)),
    );
    expect(after).toBe(snapshot);
  });

  it('injects config.status from the campaign status like the real API (S4)', async () => {
    const body = await firstValueFrom(
      get<{ data: Record<string, any> }>('/admin/campaigns/current', asAdmin),
    );
    expect(body['data']['status']).toBe('live');
    const config = body['data']['config'] as Record<string, unknown>;
    // The admin form reads `config.status` (campaign schema), never the
    // top-level one. Without this injection the field's `default: 'draft'`
    // fires and the first save silently flips a live campaign to draft.
    expect(config['status']).toBe('live');
  });

  it('persists status at the top level and keeps it out of config (S4)', async () => {
    const before = await firstValueFrom(
      get<{ data: Record<string, any> }>('/admin/campaigns/current', asAdmin),
    );
    const config = before['data']['config'] as Record<string, any>;

    const updated = await firstValueFrom(
      http.put<Record<string, any>>(
        `${API}/admin/campaigns/current`,
        { ...config, status: 'paused' },
        asAdmin,
      ),
    );
    expect(updated['data']['status']).toBe('paused');
    expect(updated['data']['config']['status']).toBe('paused');

    const after = await firstValueFrom(
      get<{ data: Record<string, any> }>('/admin/campaigns/current', asAdmin),
    );
    expect(after['data']['status']).toBe('paused');
    expect(after['data']['config']['status']).toBe('paused');
  });

  it('rejects an unknown campaign status like the real API (S4)', async () => {
    const before = await firstValueFrom(
      get<{ data: Record<string, any> }>('/admin/campaigns/current', asAdmin),
    );
    const config = before['data']['config'] as Record<string, any>;

    const err = await expectApiError(
      http.put(`${API}/admin/campaigns/current`, { ...config, status: 'borrador' }, asAdmin),
    );
    expect(err.status).toBe(400);

    const after = await firstValueFrom(
      get<{ data: Record<string, any> }>('/admin/campaigns/current', asAdmin),
    );
    expect(after['data']['status']).toBe('live');
  });

  it('lists days as { data, meta:{ total, nextCursor } } (S7 list envelope)', async () => {
    const body = await firstValueFrom(
      get<{ data: any[]; meta: { total: number; nextCursor: string | null } }>(
        '/admin/campaigns/current/days',
        asAdmin,
      ),
    );
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.meta.total).toBe(body.data.length);
    expect(body.meta.nextCursor).toBeNull();
    expect(typeof body.data[0]['day']).toBe('number');
    expect(typeof body.data[0]['tipo']).toBe('string');
  });

  it('gets one day by key and answers a 404 envelope for an unknown day', async () => {
    const day = await firstValueFrom(get<any>('/admin/campaigns/current/days/1', asAdmin));
    expect(day.data.day).toBe(1);

    const err = await expectApiError(get('/admin/campaigns/current/days/999', asAdmin));
    expect(err.status).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
  });

  it('deletes, re-creates and updates a day (day immutable on update)', async () => {
    // The seed occupies all 31 days, so the roundtrip starts by freeing day 30.
    const freed = await firstValueFrom(
      http.delete(`${API}/admin/campaigns/current/days/30`, { ...asAdmin, observe: 'response' }),
    );
    expect(freed.status).toBe(204);

    const created = await firstValueFrom(
      http.post<any>(
        `${API}/admin/campaigns/current/days`,
        { day: 30, tipo: 'mensaje', titulo: 'Día de prueba' },
        { ...asAdmin, observe: 'response' },
      ),
    );
    expect(created.status).toBe(201);
    expect(created.body.data.day).toBe(30);

    let list = await firstValueFrom(
      get<{ data: any[]; meta: { total: number; nextCursor: string | null } }>('/admin/campaigns/current/days', asAdmin),
    );
    expect(list.meta.total).toBe(list.data.length);
    expect(list.data.some((d) => d.day === 30)).toBe(true);

    const updated = await firstValueFrom(
      http.put<any>(`${API}/admin/campaigns/current/days/30`, {
        day: 1,
        titulo: 'Título cambiado',
      }, asAdmin),
    );
    expect(updated.data.day).toBe(30);
    expect(updated.data.titulo).toBe('Título cambiado');

    const deleted = await firstValueFrom(
      http.delete(`${API}/admin/campaigns/current/days/30`, { ...asAdmin, observe: 'response' }),
    );
    expect(deleted.status).toBe(204);

    list = await firstValueFrom(
      get<{ data: any[]; meta: { total: number; nextCursor: string | null } }>('/admin/campaigns/current/days', asAdmin),
    );
    expect(list.data.some((d) => d.day === 30)).toBe(false);

    const err = await expectApiError(get('/admin/campaigns/current/days/30', asAdmin));
    expect(err.status).toBe(404);
  });

  it('rejects an out-of-range day with a 422 envelope of { path, message } issues', async () => {
    const before = await firstValueFrom(
      get<{ meta: { total: number } }>('/admin/campaigns/current/days', asAdmin),
    );

    const err = await expectApiError(
      http.post(
        `${API}/admin/campaigns/current/days`,
        { day: 32, tipo: 'mensaje' },
        asAdmin,
      ),
    );
    expect(err.status).toBe(422);
    expect(err.issues.some((issue) => issue.path === 'day')).toBe(true);

    const after = await firstValueFrom(
      get<{ meta: { total: number } }>('/admin/campaigns/current/days', asAdmin),
    );
    expect(after.meta.total).toBe(before.meta.total);
  });

  it('rejects creating a duplicate day with a 409 envelope', async () => {
    const err = await expectApiError(
      http.post(`${API}/admin/campaigns/current/days`, { day: 1, tipo: 'mensaje' }, asAdmin),
    );
    expect(err.status).toBe(409);
  });

  it('does not let callers mutate stored state through a served payload', async () => {
    const first = await firstValueFrom(
      get<{ data: any[] }>('/admin/campaigns/current/days', asAdmin),
    );
    first.data[0].titulo = 'CORRUPTED';

    const second = await firstValueFrom(
      get<{ data: any[] }>('/admin/campaigns/current/days', asAdmin),
    );
    expect(second.data[0].titulo).not.toBe('CORRUPTED');
  });

  it('lists coupons with the admin DTO fields (never validFrom/validUntil)', async () => {
    const body = await firstValueFrom(
      get<{ data: any[] }>('/admin/campaigns/current/coupons', asAdmin),
    );
    expect(body.data.length).toBeGreaterThan(0);
    const row = body.data[0];
    expect(typeof row.issuedAt).toBe('string');
    expect(typeof row.expiresAt).toBe('string');
    expect(row).toHaveProperty('usedAt');
    expect(row).not.toHaveProperty('validFrom');
    expect(row).not.toHaveProperty('validUntil');

    const one = await firstValueFrom(
      get<any>(
        `/admin/campaigns/current/coupons/${encodeURIComponent(row.code)}`,
        asAdmin,
      ),
    );
    expect(one.data.code).toBe(row.code);
  });

  it('lists redemptions shaped { id, couponId, redeemedBy, at }', async () => {
    const body = await firstValueFrom(
      get<{ data: any[] }>('/admin/campaigns/current/redemptions', asAdmin),
    );
    expect(body.data.length).toBeGreaterThan(0);
    for (const key of ['id', 'couponId', 'redeemedBy', 'at']) {
      expect(body.data[0]).toHaveProperty(key);
    }
  });

  it('exports redemptions.csv as a CSV string with header + one row per redemption', async () => {
    const csv = await firstValueFrom(
      get<string>('/admin/campaigns/current/redemptions.csv', asAdmin),
    );
    expect(typeof csv).toBe('string');
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('id,couponId,redeemedBy,at');

    const list = await firstValueFrom(
      get<{ data: any[] }>('/admin/campaigns/current/redemptions', asAdmin),
    );
    expect(lines.length - 1).toBe(list.data.length);
  });

  // ── S1/S2 · tenants & super-admins CRUD ────────────────────────────────

  it('runs the tenants CRUD roundtrip and lowers a tenant logically (S6)', async () => {
    const created = await firstValueFrom(
      http.post<any>(
        `${API}/super/tenants`,
        { name: 'Tenant Nuevo', status: 'active' },
        { ...asSuper, observe: 'response' },
      ),
    );
    expect(created.status).toBe(201);
    expect(created.body.data.id).toBeTruthy();

    const updated = await firstValueFrom(
      http.put<any>(`${API}/super/tenants/${created.body.data.id}`, { name: 'Tenant Renombrado' }, asSuper),
    );
    expect(updated.data.name).toBe('Tenant Renombrado');

    // S6: DELETE is a logical delete — no 409 guard, even for a tenant
    // that still has admins or a campaign (nothing is destroyed).
    const lowered = await firstValueFrom(
      http.delete(`${API}/super/tenants/tenant-estilo-norte`, { ...asSuper, observe: 'response' }),
    );
    expect(lowered.status).toBe(204);

    const deleted = await firstValueFrom(
      http.delete(`${API}/super/tenants/${created.body.data.id}`, { ...asSuper, observe: 'response' }),
    );
    expect(deleted.status).toBe(204);

    // The records stay in the list, flagged as suspended (reversible via
    // PATCH { status: 'active' }), never spliced out.
    const list = await firstValueFrom(get<{ data: any[] }>('/super/tenants', asSuper));
    expect(list.data.find((t) => t.id === created.body.data.id)?.status).toBe('suspended');
    expect(list.data.find((t) => t.id === 'tenant-estilo-norte')?.status).toBe('suspended');
  });

  it('runs the super-admins CRUD roundtrip and validates tenantId (AC-7.4)', async () => {
    const bad = await expectApiError(
      http.post(`${API}/super/admins`, {
        email: 'nuevo@tinya.test',
        role: 'admin',
        tenantId: 'tenant-que-no-existe',
      }, asSuper),
    );
    expect(bad.status).toBe(422);
    expect(bad.issues.some((issue) => issue.path === 'tenantId')).toBe(true);

    const created = await firstValueFrom(
      http.post<any>(
        `${API}/super/admins`,
        { email: 'nuevo@tinya.test', role: 'admin', tenantId: 'tenant-estilo-norte' },
        { ...asSuper, observe: 'response' },
      ),
    );
    expect(created.status).toBe(201);
    expect(created.body.data.uid).toBeTruthy();

    const deleted = await firstValueFrom(
      http.delete(`${API}/super/admins/${created.body.data.uid}`, { ...asSuper, observe: 'response' }),
    );
    expect(deleted.status).toBe(204);

    // AC-7.3: the audit row is suspended, never removed.
    const list = await firstValueFrom(get<{ data: any[] }>('/super/admins', asSuper));
    const row = list.data.find((a) => a.uid === created.body.data.uid);
    expect(row).toBeTruthy();
    expect(row.status).toBe('suspended');
  });

  it('deactivation keeps the audit row and revokes the target session (AC-7.3)', async () => {
    // A second superadmin, so the row assertion can be read with a live session.
    const created = await firstValueFrom(
      http.post<any>(
        `${API}/super/admins`,
        { email: 'super2@tinya.test', role: 'superadmin', tenantId: 'tenant-root' },
        { ...asSuper, observe: 'response' },
      ),
    );
    expect(created.status).toBe(201);

    const deleted = await firstValueFrom(
      http.delete(`${API}/super/admins/${created.body.data.uid}`, { ...asSuper, observe: 'response' }),
    );
    expect(deleted.status).toBe(204);

    const list = await firstValueFrom(get<{ data: any[] }>('/super/admins', asSuper));
    expect(list.data.find((a) => a.uid === created.body.data.uid)?.status).toBe('suspended');
    expect(list.data.find((a) => a.uid === 'user-super-1')?.status).toBe('active');

    // Now deactivate the caller's own uid: the session dies with it.
    const selfDeleted = await firstValueFrom(
      http.delete(`${API}/super/admins/user-super-1`, { ...asSuper, observe: 'response' }),
    );
    expect(selfDeleted.status).toBe(204);

    const err = await expectApiError(
      get('/auth/me', { headers: { Authorization: `Bearer ${SUPER_TOKEN}` } }),
    );
    expect(err.status).toBe(401);
    expect(err.code).toBe('AUTH_EXPIRED');
  });

  it('POST /super/admins/:uid/actions/destroy removes the super admin permanently', async () => {
    const created = await firstValueFrom(
      http.post<any>(
        `${API}/super/admins`,
        { email: 'destroy-admin@tinya.test', role: 'admin', tenantId: 'tenant-estilo-norte' },
        { ...asSuper, observe: 'response' },
      ),
    );
    expect(created.status).toBe(201);

    const destroyed = await firstValueFrom(
      http.post(
        `${API}/super/admins/${created.body.data.uid}/actions/destroy`,
        {},
        { ...asSuper, observe: 'response' },
      ),
    );
    expect(destroyed.status).toBe(204);

    const list = await firstValueFrom(get<{ data: any[] }>('/super/admins', asSuper));
    expect(list.data.find((a) => a.uid === created.body.data.uid)).toBeUndefined();
  });

  // ── S1 · unknown routes & pass-through ─────────────────────────────────

  it('answers a 404 envelope for an unknown path under apiUrl', async () => {
    const err = await expectApiError(get('/admin/does-not-exist'));
    expect(err.status).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
  });

  it('passes requests outside apiUrl through to the real transport', () => {
    let received: unknown;
    http.get('https://external.example/keep-going').subscribe((body) => (received = body));

    const req = testing.expectOne((r) => r.url === 'https://external.example/keep-going');
    req.flush({ ok: true });
    expect(received).toEqual({ ok: true });
  });

  // ── S4 · session contract ──────────────────────────────────────────────

  it('logs in with valid credentials and never exposes the password', async () => {
    const res = await firstValueFrom(
      http.post<any>(
        `${API}/auth/login`,
        { email: 'admin@tinya.test', password: 'Admin2026!' },
        { observe: 'response' },
      ),
    );
    expect(res.status).toBe(201);
    expect(res.body.token).toBe(ADMIN_TOKEN);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.user.id).toBe('user-admin-1');
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('rejects bad credentials with a 401 AUTH_INVALID envelope', async () => {
    const err = await expectApiError(
      http.post(`${API}/auth/login`, { email: 'admin@tinya.test', password: 'mala' }),
    );
    expect(err.status).toBe(401);
    expect(err.code).toBe('AUTH_INVALID');
  });

  it('rejects login of a suspended account (identity-resolution parity)', async () => {
    const err = await expectApiError(
      http.post(`${API}/auth/login`, {
        email: 'suspendido@tinya.test',
        password: 'Suspendido2026!',
      }),
    );
    expect(err.status).toBe(401);
    expect(err.code).toBe('AUTH_INVALID');
  });

  it('restores the session from GET /auth/me with a Bearer token', async () => {
    const body = await firstValueFrom(
      get<{ user: any }>('/auth/me', { headers: { Authorization: `Bearer ${ADMIN_TOKEN}` } }),
    );
    expect(body.user.id).toBe('user-admin-1');
    expect(body.user.role).toBe('admin');
  });

  it('answers AUTH_REQUIRED on /auth/me without a token', async () => {
    const err = await expectApiError(get('/auth/me'));
    expect(err.status).toBe(401);
    expect(err.code).toBe('AUTH_REQUIRED');
  });

  it('answers AUTH_EXPIRED on /auth/me with a malformed token (AC-1.2)', async () => {
    const err = await expectApiError(
      get('/auth/me', { headers: { Authorization: 'Bearer garbage' } }),
    );
    expect(err.status).toBe(401);
    expect(err.code).toBe('AUTH_EXPIRED');
  });

  it('rejects the token after logout (AC-1.4)', async () => {
    const out = await firstValueFrom(
      http.post(`${API}/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
        observe: 'response',
      }),
    );
    expect(out.status).toBe(200);

    const err = await expectApiError(
      get('/auth/me', { headers: { Authorization: `Bearer ${ADMIN_TOKEN}` } }),
    );
    expect(err.code).toBe('AUTH_EXPIRED');
  });

  it('gates /super/** to superadmin (AC-7.1) and /admin/** to admin roles', async () => {
    const forbidden = await expectApiError(get('/super/tenants', asAdmin));
    expect(forbidden.status).toBe(403);
    expect(forbidden.code).toBe('FORBIDDEN');

    const superOk = await firstValueFrom(
      get<{ data: unknown[] }>('/super/tenants', asSuper),
    );
    expect(Array.isArray(superOk.data)).toBe(true);

    const customerBlocked = await expectApiError(get('/admin/dashboard', {
      headers: { Authorization: `Bearer ${CUSTOMER_TOKEN}` },
    }));
    expect(customerBlocked.status).toBe(403);
    expect(customerBlocked.code).toBe('FORBIDDEN');
  });

  // ── users-schema S3 · client accounts ─────────────────────────────────

  it('lists client accounts only, shaped id/name/phone/role/status', async () => {
    const body = await firstValueFrom(
      get<{ data: any[]; meta: { total: number; nextCursor: string | null } }>('/admin/users', asAdmin),
    );

    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta.total).toBe(body.data.length);
    expect(body.meta.nextCursor).toBeNull();
    expect(body.data.length).toBeGreaterThan(0);

    const row = body.data.find((u) => u.id === 'user-cliente-1');
    expect(row).toMatchObject({ role: 'usuario', status: 'active' });
    expect(typeof row.name).toBe('string');
    expect(typeof row.phone).toBe('string');

    // Admins and superadmins have their own resource, never this one.
    expect(body.data.some((u) => u.role === 'admin')).toBe(false);
    expect(body.data.some((u) => u.role === 'superadmin')).toBe(false);
  });

  it('creates a client through POST /auth/register and shows it in the list', async () => {
    const created = await firstValueFrom(
      http.post<{ id: string; name: string; role: string }>(
        `${API}/auth/register`,
        { name: 'Alta Demo', phone: '+5491111222333' },
        asAdmin,
      ),
    );

    // Same body the real API returns (AuthService.register).
    expect(created.role).toBe('usuario');
    expect(created.name).toBe('Alta Demo');
    expect(created.id).toBeTruthy();

    const list = await firstValueFrom(get<{ data: any[] }>('/admin/users', asAdmin));
    const row = list.data.find((u) => u.id === created.id);
    expect(row).toMatchObject({
      name: 'Alta Demo',
      phone: '+5491111222333',
      role: 'usuario',
      status: 'active',
    });
  });

  it('DELETE /admin/users/:key is a logical delete — record stays listed as suspended', async () => {
    const created = await firstValueFrom(
      http.post<{ id: string }>(
        `${API}/auth/register`,
        { name: 'Baja Demo', phone: '+5491111999999' },
        asAdmin,
      ),
    );

    const deleted = await firstValueFrom(
      http.delete(`${API}/admin/users/${created.id}`, { ...asAdmin, observe: 'response' }),
    );
    expect(deleted.status).toBe(204);

    const list = await firstValueFrom(get<{ data: any[] }>('/admin/users', asAdmin));
    const row = list.data.find((u) => u.id === created.id);
    expect(row).toBeTruthy();
    expect(row.status).toBe('suspended');
  });

  it('POST /admin/users/:key/actions/destroy removes the client permanently', async () => {
    const created = await firstValueFrom(
      http.post<{ id: string }>(
        `${API}/auth/register`,
        { name: 'Destroy Demo', phone: '+5491111888888' },
        asAdmin,
      ),
    );

    const destroyed = await firstValueFrom(
      http.post(
        `${API}/admin/users/${created.id}/actions/destroy`,
        {},
        { ...asAdmin, observe: 'response' },
      ),
    );
    expect(destroyed.status).toBe(204);

    const list = await firstValueFrom(get<{ data: any[] }>('/admin/users', asAdmin));
    expect(list.data.find((u) => u.id === created.id)).toBeUndefined();
  });

  it('gates POST /auth/register to admin and superadmin (API @Roles parity)', async () => {
    const anonymous = await expectApiError(
      http.post(`${API}/auth/register`, { name: 'X', phone: '+5491111000000' }),
    );
    expect(anonymous.status).toBe(401);
    expect(anonymous.code).toBeFalsy();

    const customer = await expectApiError(
      http.post(`${API}/auth/register`, { name: 'X', phone: '+5491111000000' }, {
        headers: { Authorization: `Bearer ${CUSTOMER_TOKEN}` },
      }),
    );
    expect(customer.status).toBe(403);
    expect(customer.code).toBe('FORBIDDEN');

    const superOk = await firstValueFrom(
      http.post<{ role: string }>(`${API}/auth/register`, {
        name: 'Alta Super',
        phone: '+5491111000111',
      }, asSuper),
    );
    expect(superOk.role).toBe('usuario');
  });

  it('kills the issued session and blocks re-login after a client logical delete (S8 parity)', async () => {
    // The seed client opens a session BEFORE the delete — the bug this pins:
    // flagging the row alone leaves the auth side untouched.
    const login = await firstValueFrom(
      http.post<{ token: string }>(`${API}/auth/login`, {
        email: 'cliente@tinya.test',
        password: 'Cliente2026!',
      }),
    );
    const token = login.token;

    const deleted = await firstValueFrom(
      http.delete(`${API}/admin/users/user-cliente-1`, { ...asAdmin, observe: 'response' }),
    );
    expect(deleted.status).toBe(204);

    // The logical delete revokes the uid: the issued session dies with it…
    const meErr = await expectApiError(
      http.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
    );
    expect(meErr.status).toBe(401);

    // …and the credentials no longer open a new one (identity-resolution parity).
    const loginErr = await expectApiError(
      http.post(`${API}/auth/login`, { email: 'cliente@tinya.test', password: 'Cliente2026!' }),
    );
    expect(loginErr.status).toBe(401);
  });

  // ── S5 · bootstrap must not hijack anonymous visitors ──────────────────

  it('fails anonymous bootstrap calls as plain 401 without navigating to /login', async () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    // Exactly what ConfigService's app-initializer fires for every visitor.
    const dash = await expectApiError(get('/admin/dashboard'));
    expect(dash.status).toBe(401);
    expect(dash.code).toBeFalsy();

    const campaign = await expectApiError(get('/admin/campaigns/current'));
    expect(campaign.status).toBe(401);
    expect(campaign.code).toBeFalsy();

    expect(navigate).not.toHaveBeenCalled();
  });

  it('navigates to /login when a presented token is rejected (dead session)', async () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const err = await expectApiError(
      get('/admin/dashboard', { headers: { Authorization: 'Bearer garbage-token' } }),
    );
    expect(err.status).toBe(401);
    expect(err.code).toBe('AUTH_EXPIRED');
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  // ── S6 · custom actions ────────────────────────────────────────────────

  it('apply-deadline sets vence on coupon days and counts only the changed ones (AC-5.3)', async () => {
    const before = await firstValueFrom(
      get<{ data: any[]; meta: { total: number; nextCursor: string | null } }>('/admin/campaigns/current/days', asAdmin),
    );
    const campaign = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    const calendario = (campaign.data['config'] as Record<string, unknown>)['calendario'] as CalendarConfig;
    const defaultVence = campaignEndISO(calendario);
    const expected = before.data.filter((d) => d.tipo === 'cupon' && d.vence !== defaultVence);
    expect(expected.length).toBeGreaterThan(0);
    const nonCouponsBefore = JSON.stringify(before.data.filter((d) => d.tipo !== 'cupon'));

    const result = await firstValueFrom(
      http.post<{ updated: number }>(
        `${API}/admin/campaigns/current/apply-deadline`,
        {},
        asAdmin,
      ),
    );
    expect(result.updated).toBe(expected.length);

    const after = await firstValueFrom(
      get<{ data: any[]; meta: { total: number; nextCursor: string | null } }>('/admin/campaigns/current/days', asAdmin),
    );
    for (const day of after.data.filter((d) => d.tipo === 'cupon')) {
      expect(day.vence).toBe(defaultVence);
    }
    expect(JSON.stringify(after.data.filter((d) => d.tipo !== 'cupon'))).toBe(nonCouponsBefore);

    const again = await firstValueFrom(
      http.post<{ updated: number }>(
        `${API}/admin/campaigns/current/apply-deadline`,
        {},
        asAdmin,
      ),
    );
    expect(again.updated).toBe(0);
  });

  it('keeps fixed diseno keys and negocio.prefijo when the PUT only touches diseno.tipo (S14 deep merge)', async () => {
    const updated = await firstValueFrom(
      http.put<Record<string, any>>(
        `${API}/admin/campaigns/current`,
        { diseno: { tipo: 'arbol' } },
        asAdmin,
      ),
    );
    const config = updated['data']['config'] as Record<string, any>;
    expect(config['diseno']['tipo']).toBe('arbol');
    // Omitted fixed keys survive the deep merge.
    expect(config['diseno']['icono']).toBe('🎁');
    expect(config['diseno']['columnas']).toBe(6);
    // negocio.prefijo is not editable and must not be wiped.
    expect(config['negocio']['prefijo']).toBe('EN');

    const after = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    expect((after['data']['config'] as Record<string, any>)['negocio']['prefijo']).toBe('EN');
    expect((after['data']['config'] as Record<string, any>)['diseno']['tipo']).toBe('arbol');
  });

  // ── S9 · bidirectional name sync (mock parity) ─────────────────────────

  it('PATCH /super/tenants/:key renames the campaign tenant and syncs campaign config.negocio.nombre', async () => {
    const renamed = await firstValueFrom(
      http.patch<{ data: any }>(
        `${API}/super/tenants/tenant-estilo-norte`,
        { name: 'Nuevo Nombre' },
        asSuper,
      ),
    );
    expect(renamed.data.name).toBe('Nuevo Nombre');

    const campaign = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    const config = campaign.data['config'] as Record<string, any>;
    expect(config['negocio']['nombre']).toBe('Nuevo Nombre');
    // Deep-set one key: logo and prefijo stay campaign-only, config never replaced.
    expect(config['negocio']['logo']).toBe('✂️');
    expect(config['negocio']['prefijo']).toBe('EN');
  });

  it('PUT /super/tenants/:key renames the campaign tenant and syncs campaign config.negocio.nombre', async () => {
    const renamed = await firstValueFrom(
      http.put<{ data: any }>(
        `${API}/super/tenants/tenant-estilo-norte`,
        { name: 'Nuevo Nombre' },
        asSuper,
      ),
    );
    expect(renamed.data.name).toBe('Nuevo Nombre');

    const campaign = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    const config = campaign.data['config'] as Record<string, any>;
    expect(config['negocio']['nombre']).toBe('Nuevo Nombre');
    expect(config['negocio']['logo']).toBe('✂️');
    expect(config['negocio']['prefijo']).toBe('EN');
  });

  it('PUT /admin/campaigns/current with a new negocio.nombre syncs the matching tenants row name', async () => {
    const updated = await firstValueFrom(
      http.put<{ data: any }>(
        `${API}/admin/campaigns/current`,
        { negocio: { nombre: 'Nuevo Nombre' } },
        asAdmin,
      ),
    );
    const config = updated.data['config'] as Record<string, any>;
    expect(config['negocio']['nombre']).toBe('Nuevo Nombre');
    expect(config['negocio']['logo']).toBe('✂️');

    const list = await firstValueFrom(get<{ data: any[] }>('/super/tenants', asSuper));
    const row = list.data.find((t) => t.id === 'tenant-estilo-norte');
    expect(row?.name).toBe('Nuevo Nombre');
    // Other tenants stay standalone.
    expect(list.data.find((t) => t.id === 'tenant-barrio')?.name).toBe('Barrio Café');
  });

  it('unchanged tenant name writes nothing to the campaign', async () => {
    const before = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    const beforeNombre = (before.data['config'] as Record<string, any>)['negocio']['nombre'];

    await firstValueFrom(
      http.put(`${API}/super/tenants/tenant-estilo-norte`, { name: 'Estilo Norte' }, asSuper),
    );

    const after = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    expect((after.data['config'] as Record<string, any>)['negocio']['nombre']).toBe(beforeNombre);
  });

  it('unchanged campaign negocio.nombre writes nothing to the tenants rows', async () => {
    const before = await firstValueFrom(get<{ data: any[] }>('/super/tenants', asSuper));
    const beforeName = before.data.find((t) => t.id === 'tenant-estilo-norte')?.name;

    await firstValueFrom(
      http.put(`${API}/admin/campaigns/current`, { pagina: { titulo: 'Otro título' } }, asAdmin),
    );

    const after = await firstValueFrom(get<{ data: any[] }>('/super/tenants', asSuper));
    expect(after.data.find((t) => t.id === 'tenant-estilo-norte')?.name).toBe(beforeName);
  });

  it('renaming a non-campaign tenant leaves the campaign nombre unchanged', async () => {
    const before = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    const beforeNombre = (before.data['config'] as Record<string, any>)['negocio']['nombre'];

    await firstValueFrom(
      http.put(`${API}/super/tenants/tenant-barrio`, { name: 'Barrio Renombrado' }, asSuper),
    );

    const after = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    expect((after.data['config'] as Record<string, any>)['negocio']['nombre']).toBe(beforeNombre);
    expect((after.data['config'] as Record<string, any>)['negocio']['logo']).toBe('✂️');
  });

  it('PATCH/PUT an unknown tenant answers 404 and leaves the campaign alone', async () => {
    const err = await expectApiError(
      http.put(`${API}/super/tenants/tenant-inexistente`, { name: 'X' }, asSuper),
    );
    expect(err.status).toBe(404);
    expect(err.code).toBe('NOT_FOUND');

    const campaign = await firstValueFrom(
      get<{ data: Record<string, unknown> }>('/admin/campaigns/current', asAdmin),
    );
    expect((campaign.data['config'] as Record<string, any>)['negocio']['nombre']).toBe(
      'Peluquería Estilo Norte',
    );
  });

  it('PATCH campaign rejects forbidden fields and invalid status, leaving data unchanged', async () => {
    const snapshot = JSON.stringify(
      await firstValueFrom(get<Record<string, unknown>>('/admin/campaigns/current', asAdmin)),
    );

    const errSecret = await expectApiError(
      http.patch(`${API}/admin/campaigns/current`, { fechaSimulada: '2026-12-24' }, asAdmin),
    );
    expect(errSecret.status).toBe(400);

    const errStatus = await expectApiError(
      http.patch(`${API}/admin/campaigns/current`, { status: 'borrador' }, asAdmin),
    );
    expect(errStatus.status).toBe(400);

    const after = JSON.stringify(
      await firstValueFrom(get<Record<string, unknown>>('/admin/campaigns/current', asAdmin)),
    );
    expect(after).toBe(snapshot);
  });

  // ── S9 · the pipeline itself ───────────────────────────────────────────

  it('never reaches the transport for apiUrl requests (mock short-circuits)', async () => {
    await firstValueFrom(get('/admin/dashboard', asAdmin));
    testing.expectNone((req) => req.url.startsWith(API));
  });
});
