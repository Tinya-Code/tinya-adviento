import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
  type HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { Observable, of, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { MockAdminStore } from './mock-admin.store';
import type { MockRole } from './mock-auth.seed';

// ── Messages (Spanish, same voice as the engine's transport messages) ──────

const MSG_NOT_FOUND = 'No se encontró el recurso solicitado.';
const MSG_EXPIRED = 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
const MSG_REQUIRED = 'Debes iniciar sesión para continuar.';
const MSG_INVALID_CREDENTIALS = 'Email o contraseña incorrectos.';
const MSG_FORBIDDEN = 'No tienes permisos para realizar esta acción.';
const MSG_FORBIDDEN_FIELDS = 'La solicitud contiene campos no permitidos.';
const MSG_INVALID_STATUS = 'Estado de campaña inválido. Usa draft, live o paused.';
const MSG_DAY_RANGE = 'El día debe estar entre 1 y 31.';
const MSG_DAY_DUPLICATE = 'Ya existe un día con ese número.';
const MSG_TENANT_DUPLICATE = 'Ya existe un tenant con ese nombre.';
const MSG_TENANT_MISSING = 'El tenant indicado no existe.';

// ── Routing model ──────────────────────────────────────────────────────────

interface RouteContext {
  /** Request path relative to `apiUrl` (e.g. `/admin/dashboard`). */
  path: string;
  /** Query string parameters (e.g. `?search=&limit=&cursor=`). */
  query: Record<string, string>;
  /** `{key}` captures from the matched pattern, already URL-decoded. */
  captures: Record<string, string>;
  body: Record<string, unknown>;
  token: string | null;
  store: MockAdminStore;
}

type MockResult =
  | { kind: 'response'; status: number; body?: unknown }
  | { kind: 'transport-error'; status: number; statusText: string };

interface Route {
  method: string;
  /** Segment pattern; `{name}` captures one URL-decoded segment. */
  pattern: string[];
  handle: (ctx: RouteContext) => MockResult;
}

interface MockIssue {
  path: string;
  message: string;
}

/**
 * Backend errors travel as HTTP 200 + `{ error }` envelope — the exact body
 * `apiErrorInterceptor` turns into an `ApiError` (and the only shape that may
 * trigger `applyAuthCode`).
 */
function envelope(
  status: number,
  message: string,
  path: string,
  code?: string,
  errors?: MockIssue[],
): MockResult {
  return {
    kind: 'response',
    status: 200,
    body: {
      error: {
        status,
        message,
        path,
        ...(code ? { code } : {}),
        ...(errors ? { errors } : {}),
      },
    },
  };
}

/** Transport-level failure: a real non-2xx response, no envelope, no `applyAuthCode`. */
function transportError(status: number, statusText: string): MockResult {
  return { kind: 'transport-error', status, statusText };
}

function page<T>(items: T[]): { data: T[]; meta: { total: number; nextCursor: string | null } } {
  return { data: items, meta: { total: items.length, nextCursor: null } };
}

function text(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === 'string' ? value : '';
}

function numberKey(ctx: RouteContext): number {
  return Number(ctx.captures['key']);
}

// ── Route table (S1: the complete engine surface) ──────────────────────────

const ROUTES: Route[] = [
  // Sessions (public)
  {
    method: 'POST',
    pattern: ['auth', 'login'],
    handle: (ctx) => {
      const session = ctx.store.login(text(ctx.body, 'email'), text(ctx.body, 'password'));
      return session
        ? { kind: 'response', status: 201, body: session }
        : envelope(401, MSG_INVALID_CREDENTIALS, ctx.path, 'AUTH_INVALID');
    },
  },
  {
    method: 'GET',
    pattern: ['auth', 'me'],
    handle: (ctx) => {
      if (!ctx.token) return envelope(401, MSG_REQUIRED, ctx.path, 'AUTH_REQUIRED');
      const user = ctx.store.me(ctx.token);
      return user
        ? { kind: 'response', status: 200, body: { user } }
        : envelope(401, MSG_EXPIRED, ctx.path, 'AUTH_EXPIRED');
    },
  },
  {
    method: 'POST',
    pattern: ['auth', 'logout'],
    handle: (ctx) => {
      ctx.store.logout(ctx.token);
      return { kind: 'response', status: 200, body: {} };
    },
  },

  // Dashboard & campaign (singleton, endpoints 10–12)
  {
    method: 'GET',
    pattern: ['admin', 'dashboard'],
    handle: (ctx) => ({ kind: 'response', status: 200, body: { data: ctx.store.getDashboard() } }),
  },
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current'],
    handle: (ctx) => ({ kind: 'response', status: 200, body: { data: ctx.store.getCampaign() } }),
  },
  {
    method: 'PUT',
    pattern: ['admin', 'campaigns', 'current'],
    handle: (ctx) => {
      const result = ctx.store.updateCampaign(ctx.body);
      if (result.ok) {
        return { kind: 'response', status: 200, body: { data: result.value } };
      }
      return result.error === 'invalid_status'
        ? envelope(400, MSG_INVALID_STATUS, ctx.path, 'BAD_REQUEST')
        : envelope(400, MSG_FORBIDDEN_FIELDS, ctx.path, 'BAD_REQUEST');
    },
  },
  {
    method: 'PATCH',
    pattern: ['admin', 'campaigns', 'current'],
    handle: (ctx) => {
      const result = ctx.store.updateCampaign(ctx.body);
      if (result.ok) {
        return { kind: 'response', status: 200, body: { data: result.value } };
      }
      return result.error === 'invalid_status'
        ? envelope(400, MSG_INVALID_STATUS, ctx.path, 'BAD_REQUEST')
        : envelope(400, MSG_FORBIDDEN_FIELDS, ctx.path, 'BAD_REQUEST');
    },
  },

  // Calendar days (endpoints 13–17)
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current', 'days'],
    handle: (ctx) => ({ kind: 'response', status: 200, body: page(ctx.store.listDays()) }),
  },
  {
    method: 'POST',
    pattern: ['admin', 'campaigns', 'current', 'days'],
    handle: (ctx) => {
      const result = ctx.store.createDay(ctx.body);
      if (result.ok) return { kind: 'response', status: 201, body: { data: result.value } };
      if (result.error === 'invalid_day') {
        return envelope(422, MSG_DAY_RANGE, ctx.path, 'VALIDATION_FAILED', [
          { path: 'day', message: MSG_DAY_RANGE },
        ]);
      }
      return envelope(409, MSG_DAY_DUPLICATE, ctx.path, 'CONFLICT');
    },
  },
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current', 'days', '{key}'],
    handle: (ctx) => {
      const day = ctx.store.getDay(numberKey(ctx));
      return day
        ? { kind: 'response', status: 200, body: { data: day } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },
  {
    method: 'PUT',
    pattern: ['admin', 'campaigns', 'current', 'days', '{key}'],
    handle: (ctx) => {
      const result = ctx.store.updateDay(numberKey(ctx), ctx.body);
      return result.ok
        ? { kind: 'response', status: 200, body: { data: result.value } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },
  {
    method: 'DELETE',
    pattern: ['admin', 'campaigns', 'current', 'days', '{key}'],
    handle: (ctx) =>
      ctx.store.deleteDay(numberKey(ctx))
        ? { kind: 'response', status: 204 }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND'),
  },

  // Custom actions (admin-actions.ts)
  {
    method: 'POST',
    pattern: ['admin', 'campaigns', 'current', 'apply-deadline'],
    handle: (ctx) => ({
      kind: 'response',
      status: 200,
      body: { updated: ctx.store.applyDeadline() },
    }),
  },

  // Coupons (read-only, endpoints 19–20)
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current', 'coupons'],
    handle: (ctx) => ({ kind: 'response', status: 200, body: page(ctx.store.listCoupons()) }),
  },
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current', 'coupons', '{key}'],
    handle: (ctx) => {
      const coupon = ctx.store.getCoupon(ctx.captures['key']);
      return coupon
        ? { kind: 'response', status: 200, body: { data: coupon } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },

  // Redemptions (read-only, endpoints 21–23) — `.csv` before `{key}`
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current', 'redemptions.csv'],
    handle: (ctx) => ({ kind: 'response', status: 200, body: ctx.store.redemptionsCsv() }),
  },
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current', 'redemptions'],
    handle: (ctx) => ({
      kind: 'response',
      status: 200,
      body: page(ctx.store.listRedemptions()),
    }),
  },
  {
    method: 'GET',
    pattern: ['admin', 'campaigns', 'current', 'redemptions', '{key}'],
    handle: (ctx) => {
      const redemption = ctx.store.getRedemption(ctx.captures['key']);
      return redemption
        ? { kind: 'response', status: 200, body: { data: redemption } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },

  // Tenants (endpoints 24–28)
  {
    method: 'GET',
    pattern: ['super', 'tenants'],
    handle: (ctx) => {
      const all = ctx.store.listTenants();
      const term = (ctx.query['search'] ?? '').toLowerCase().trim();
      let filtered = term
        ? all.filter((t) => t.name.toLowerCase().includes(term))
        : all;
      const total = filtered.length;

      const cursor = ctx.query['cursor'] ?? '';
      let startIndex = 0;
      if (cursor) {
        const cursorIndex = filtered.findIndex((t) => t.id === cursor);
        startIndex = cursorIndex >= 0 ? cursorIndex + 1 : filtered.length;
      }
      filtered = filtered.slice(startIndex);

      const limit = ctx.query['limit'] ? Number(ctx.query['limit']) : filtered.length;
      const page = filtered.slice(0, limit);

      const nextCursor: string | null =
        page.length === limit && startIndex + page.length < total
          ? page[page.length - 1]?.id ?? null
          : null;

      return {
        kind: 'response',
        status: 200,
        body: { data: page, meta: { total, nextCursor } },
      };
    },
  },
  {
    method: 'POST',
    pattern: ['super', 'tenants'],
    handle: (ctx) => {
      const result = ctx.store.createTenant(ctx.body);
      return result.ok
        ? { kind: 'response', status: 201, body: { data: result.value } }
        : envelope(409, MSG_TENANT_DUPLICATE, ctx.path, 'CONFLICT');
    },
  },
  {
    method: 'GET',
    pattern: ['super', 'tenants', '{key}'],
    handle: (ctx) => {
      const tenant = ctx.store.getTenant(ctx.captures['key']);
      return tenant
        ? { kind: 'response', status: 200, body: { data: tenant } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },
  {
    method: 'PUT',
    pattern: ['super', 'tenants', '{key}'],
    handle: (ctx) => {
      const result = ctx.store.updateTenant(ctx.captures['key'], ctx.body);
      return result.ok
        ? { kind: 'response', status: 200, body: { data: result.value } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },
  {
    method: 'PATCH',
    pattern: ['super', 'tenants', '{key}'],
    handle: (ctx) => {
      const result = ctx.store.updateTenant(ctx.captures['key'], ctx.body);
      return result.ok
        ? { kind: 'response', status: 200, body: { data: result.value } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },
  {
    method: 'DELETE',
    pattern: ['super', 'tenants', '{key}'],
    // S6 logical delete: 204 flags the tenant as suspended (no 409 guard —
    // nothing is destroyed); 404 only for an unknown key.
    handle: (ctx) =>
      ctx.store.deleteTenant(ctx.captures['key']) === 'deleted'
        ? { kind: 'response', status: 204 }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND'),
  },

  // Super admins directory (endpoints 29–33)
  {
    method: 'GET',
    pattern: ['super', 'admins'],
    handle: (ctx) => ({ kind: 'response', status: 200, body: page(ctx.store.listSuperAdmins()) }),
  },
  {
    method: 'POST',
    pattern: ['super', 'admins'],
    handle: (ctx) => {
      const result = ctx.store.createSuperAdmin(ctx.body);
      if (result.ok) return { kind: 'response', status: 201, body: { data: result.value } };
      if (result.error === 'invalid_tenant') {
        return envelope(422, MSG_TENANT_MISSING, ctx.path, 'VALIDATION_FAILED', [
          { path: 'tenantId', message: MSG_TENANT_MISSING },
        ]);
      }
      return envelope(409, 'Ya existe un usuario con ese email.', ctx.path, 'CONFLICT');
    },
  },
  {
    method: 'GET',
    pattern: ['super', 'admins', '{key}'],
    handle: (ctx) => {
      const row = ctx.store.getSuperAdmin(ctx.captures['key']);
      return row
        ? { kind: 'response', status: 200, body: { data: row } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },
  {
    method: 'PUT',
    pattern: ['super', 'admins', '{key}'],
    handle: (ctx) => {
      const result = ctx.store.updateSuperAdmin(ctx.captures['key'], ctx.body);
      return result.ok
        ? { kind: 'response', status: 200, body: { data: result.value } }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND');
    },
  },
  {
    method: 'DELETE',
    pattern: ['super', 'admins', '{key}'],
    handle: (ctx) =>
      ctx.store.deactivateSuperAdmin(ctx.captures['key'])
        ? { kind: 'response', status: 204 }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND'),
  },
  {
    method: 'POST',
    pattern: ['super', 'admins', '{key}', 'actions', 'destroy'],
    // S8: permanent deletion — removes the row and kills its auth identity.
    handle: (ctx) =>
      ctx.store.destroySuperAdmin(ctx.captures['key'])
        ? { kind: 'response', status: 204 }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND'),
  },

  // Client accounts (users-schema S3)
  {
    method: 'GET',
    pattern: ['admin', 'users'],
    handle: (ctx) => ({ kind: 'response', status: 200, body: page(ctx.store.listUsers()) }),
  },
  {
    method: 'DELETE',
    pattern: ['admin', 'users', '{key}'],
    // S8: DELETE is a logical delete — flag suspended, never splice.
    handle: (ctx) =>
      ctx.store.suspendClient(ctx.captures['key'])
        ? { kind: 'response', status: 204 }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND'),
  },
  {
    method: 'POST',
    pattern: ['admin', 'users', '{key}', 'actions', 'destroy'],
    // S8: permanent deletion — removes the row and kills its auth identity.
    handle: (ctx) =>
      ctx.store.destroyClient(ctx.captures['key'])
        ? { kind: 'response', status: 204 }
        : envelope(404, MSG_NOT_FOUND, ctx.path, 'NOT_FOUND'),
  },
  {
    method: 'POST',
    pattern: ['auth', 'register'],
    handle: (ctx) => ({
      kind: 'response',
      status: 201,
      body: ctx.store.registerUser(text(ctx.body, 'name'), text(ctx.body, 'phone')),
    }),
  },
];

// ── Matching, gating, transport ────────────────────────────────────────────

function matchRoute(
  method: string,
  segments: string[],
): { route: Route; captures: Record<string, string> } | null {
  for (const route of ROUTES) {
    if (route.method !== method || route.pattern.length !== segments.length) continue;
    const captures: Record<string, string> = {};
    let hit = true;
    for (let index = 0; index < segments.length; index += 1) {
      const expected = route.pattern[index];
      if (expected.startsWith('{') && expected.endsWith('}')) {
        captures[expected.slice(1, -1)] = segments[index];
      } else if (expected !== segments[index]) {
        hit = false;
        break;
      }
    }
    if (hit) return { route, captures };
  }
  return null;
}

/**
 * Role gates (S4/S5). `null` means allowed; anything else is the response the
 * caller gets. The ordering carries the bootstrap contract:
 *
 * - no `Authorization` header → **plain 401** (no envelope): the app-initializer
 *   fetches must fail silently or `applyAuthCode` would send every anonymous
 *   visitor to `/login`;
 * - a header the store rejects → `AUTH_EXPIRED` envelope (a dead session must
 *   navigate);
 * - insufficient role → `FORBIDDEN` envelope (no navigation).
 */
function gate(
  segments: string[],
  token: string | null,
  store: MockAdminStore,
  path: string,
): MockResult | null {
  const root = segments[0];
  // `POST /auth/register` is the API's only guarded auth route
  // (`@Roles('admin', 'superadmin')`); every other `auth/**` route is public.
  const roles: MockRole[] | null =
    root === 'super'
      ? ['superadmin']
      : root === 'admin' || (root === 'auth' && segments[1] === 'register')
        ? ['admin', 'superadmin']
        : null;
  if (!roles) return null;
  if (!token) return transportError(401, 'Unauthorized');
  const role = store.sessionRole(token);
  if (!role) return envelope(401, MSG_EXPIRED, path, 'AUTH_EXPIRED');
  if (!roles.includes(role)) return envelope(403, MSG_FORBIDDEN, path, 'FORBIDDEN');
  return null;
}

function bearerToken(req: HttpRequest<unknown>): string | null {
  const header = req.headers.get('Authorization');
  const match = header ? /^Bearer\s+(.+)$/i.exec(header) : null;
  return match ? match[1].trim() : null;
}

function respond(result: MockResult, req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  if (result.kind === 'transport-error') {
    return throwError(
      () =>
        new HttpErrorResponse({
          status: result.status,
          statusText: result.statusText,
          url: req.url,
        }),
    );
  }
  return of(new HttpResponse({ status: result.status, body: result.body ?? null, url: req.url }));
}

/**
 * Serves the admin engine's REST surface from `MockAdminStore` while
 * `environment.useMocks` is true (S8 registers it after `apiErrorInterceptor`,
 * so envelopes are converted to `ApiError` exactly as with the real backend).
 * Requests outside `apiUrl` pass through untouched.
 */
export const mockAdminInterceptor: HttpInterceptorFn = (req, next) => {
  const store = inject(MockAdminStore);
  const configured = inject(API_URL, { optional: true });
  const base = (configured ?? environment.apiUrl).replace(/\/+$/, '');

  if (req.url !== base && !req.url.startsWith(`${base}/`)) {
    return next(req);
  }

  // Query and hash never reach the store (A3: the engine filters client-side).
  const rawPath = req.url.slice(base.length);
  const [pathPart, queryString] = rawPath.split('?');
  const path = (pathPart.split('#')[0] || '/');
  const query = queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {};
  const segments = path
    .split('/')
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));

  // Route first (S1): an unknown path is a mock gap and must surface as 404
  // even before auth, instead of silently reaching a dead network.
  const matched = matchRoute(req.method.toUpperCase(), segments);
  if (!matched) return respond(envelope(404, MSG_NOT_FOUND, path, 'NOT_FOUND'), req);

  const token = bearerToken(req);
  const blocked = gate(segments, token, store, path);
  if (blocked) return respond(blocked, req);

  const ctx: RouteContext = {
    path,
    query,
    captures: matched.captures,
    body: typeof req.body === 'object' && req.body !== null && !Array.isArray(req.body)
      ? (req.body as Record<string, unknown>)
      : {},
    token,
    store,
  };
  return respond(matched.route.handle(ctx), req);
};
