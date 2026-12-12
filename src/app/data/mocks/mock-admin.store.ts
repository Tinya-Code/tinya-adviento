import { Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';
import { MOCK_AUTH_USERS, type MockRole, type MockUserRecord } from './mock-auth.seed';
import campaignSeed from './json/campaigns/aviento.json';
import couponsSeed from './json/admin/coupons.json';
import dashboardSeed from './json/admin/dashboard.json';
import daysSeed from './json/admin/days.json';
import redemptionsSeed from './json/admin/redemptions.json';
import superAdminsSeed from './json/admin/super-admins.json';
import tenantsSeed from './json/admin/tenants.json';

/** One `DayContent` row (doc §5). */
export interface MockDay {
  day: number;
  tipo: string;
  vence?: string;
  [key: string]: unknown;
}

/** Admin coupon DTO (doc endpoint 19): `validFrom/validUntil/redeemedAt` are mapped away. */
export interface MockCoupon {
  code: string;
  day: number;
  status: 'issued' | 'redeemed' | 'expired';
  clientId: string;
  issuedAt: string;
  expiresAt: string;
  usedAt: string | null;
}

/** Redemption row (doc endpoint 21). */
export interface MockRedemption {
  id: string;
  couponId: string;
  redeemedBy: string;
  at: string;
}

/** Tenant row (doc endpoint 24). */
export interface MockTenant {
  id: string;
  name: string;
  plan: string;
  status: string;
  createdAt: string;
}

/** `/super/admins` directory row (doc endpoint 29). */
export interface MockAdminDirectoryRow {
  uid: string;
  email: string;
  role: string;
  tenantId: string;
  active: boolean;
}

/** Public shape of a session user (doc endpoint 1): never carries a password. */
export interface MockSessionUser {
  id: string;
  email: string;
  name: string;
  role: MockRole;
  tenantId: string;
}

export type StoreOk<T> = { ok: true; value: T };
export type StoreErr<E extends string> = { ok: false; error: E };

/** Identity fields the engine never owns: PUT bodies cannot change them. */
const IDENTITY_KEYS = ['id', 'slug', 'status', 'tenantId', 'createdAt'];

const PLACEHOLDER_UPLOAD_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='160'>" +
      "<rect width='240' height='160' fill='#e2e8f0'/>" +
      "<rect x='70' y='55' width='100' height='70' rx='6' fill='#94a3b8'/>" +
      "<rect x='70' y='45' width='100' height='24' rx='4' fill='#64748b'/>" +
      "<rect x='114' y='45' width='12' height='80' fill='#cbd5e1'/>" +
      '</svg>',
  );

function clone<T>(value: T): T {
  return structuredClone(value);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * In-memory backend behind `mockAdminInterceptor`.
 *
 * Seeded once per injector from `json/**` (the exact bodies the future NestJS
 * API will serve), serves deep clones so callers can never corrupt state, and
 * resets on reload. Session tokens use the same `mock-jwt-${role}-${id}` format
 * the auth orchestrator seeds into sessionStorage, so modal-login sessions and
 * engine-login sessions are interchangeable.
 */
@Injectable({ providedIn: 'root' })
export class MockAdminStore {
  private readonly campaign: { id: string; slug: string; status: string; config: Record<string, unknown> } =
    (() => {
      const seed = campaignSeed as unknown as {
        id: string;
        slug: string;
        status: string;
        config: Record<string, unknown>;
      };
      return { id: seed.id, slug: seed.slug, status: seed.status, config: clone(seed.config) };
    })();

  private readonly dashboard = clone(dashboardSeed) as Record<string, number>;
  private readonly days: MockDay[] = clone(daysSeed) as MockDay[];
  private readonly coupons: MockCoupon[] = clone(couponsSeed) as MockCoupon[];
  private readonly redemptions: MockRedemption[] = clone(redemptionsSeed) as MockRedemption[];
  private readonly tenants: MockTenant[] = clone(tenantsSeed) as MockTenant[];
  private readonly superAdmins: MockAdminDirectoryRow[] = clone(superAdminsSeed) as MockAdminDirectoryRow[];

  /** Tokens invalidated by `POST /auth/logout`. */
  private readonly revokedTokens = new Set<string>();
  /** Uids invalidated by `DELETE /super/admins/:key` (AC-7.3). */
  private readonly revokedUids = new Set<string>();

  // ── Dashboard & campaign ────────────────────────────────────────────────

  getDashboard(): Record<string, number> {
    return clone(this.dashboard);
  }

  /**
   * Campaign document: identity at top level + nested `config`. Mirrors the
   * real API's `CampaignDocument` (`GET/PUT /admin/campaigns/current`), which
   * `campaignSchema.endpoint.responseUnwrap: { dataKey: 'config' }` expects.
   */
  getCampaign(): Record<string, unknown> {
    const { id, slug, status, config } = this.campaign;
    return { id, slug, status, config: clone(config) };
  }

  updateCampaign(
    patch: Record<string, unknown>,
  ): StoreOk<Record<string, unknown>> | StoreErr<'forbidden_fields'> {
    // Same contract as the real API: `{ config, status? }` wrapper or a
    // direct config body (`body.config ?? body`).
    const candidate = (
      isPlainObject(patch['config']) ? patch['config'] : patch
    ) as Record<string, unknown>;
    if (this.hasForbiddenFields(candidate)) {
      return { ok: false, error: 'forbidden_fields' };
    }
    for (const [key, value] of Object.entries(candidate)) {
      if (IDENTITY_KEYS.includes(key)) continue;
      this.campaign.config[key] = clone(value);
    }
    return { ok: true, value: this.getCampaign() };
  }

  /** AC-4.3: secrets and simulated-clock fields never reach storage. */
  private hasForbiddenFields(body: Record<string, unknown>): boolean {
    if ('fechaSimulada' in body || 'modo' in body) return true;
    const canje = body['canje'];
    return isPlainObject(canje) && ('pin' in canje || 'secreto' in canje);
  }

  // ── Days (endpoints 13–18) ──────────────────────────────────────────────

  listDays(): MockDay[] {
    return clone(this.days);
  }

  getDay(key: number): MockDay | null {
    const found = this.days.find((day) => day.day === key);
    return found ? clone(found) : null;
  }

  createDay(
    payload: Record<string, unknown>,
  ): StoreOk<MockDay> | StoreErr<'invalid_day' | 'duplicate'> {
    const day = Number(payload['day']);
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      return { ok: false, error: 'invalid_day' };
    }
    if (this.days.some((existing) => existing.day === day)) {
      return { ok: false, error: 'duplicate' };
    }
    const row = { ...clone(payload), day } as MockDay;
    this.days.push(row);
    this.days.sort((left, right) => left.day - right.day);
    return { ok: true, value: clone(row) };
  }

  /** `day` is the key: a body trying to move it is forced back (endpoint 15 note). */
  updateDay(
    key: number,
    payload: Record<string, unknown>,
  ): StoreOk<MockDay> | StoreErr<'not_found'> {
    const index = this.days.findIndex((day) => day.day === key);
    if (index === -1) return { ok: false, error: 'not_found' };
    const merged: MockDay = { ...this.days[index], ...(clone(payload) as Partial<MockDay>), day: key };
    this.days[index] = merged;
    return { ok: true, value: clone(merged) };
  }

  deleteDay(key: number): boolean {
    const index = this.days.findIndex((day) => day.day === key);
    if (index === -1) return false;
    this.days.splice(index, 1);
    return true;
  }

  /** AC-5.3: applies `config.canje.vence` to coupon days; counts only changes. */
  applyDeadline(): number {
    const canje = this.campaign.config['canje'];
    const defaultVence = isPlainObject(canje) ? canje['vence'] : undefined;
    if (typeof defaultVence !== 'string' || defaultVence === '') return 0;
    let updated = 0;
    for (const day of this.days) {
      if (day.tipo === 'cupon' && day.vence !== defaultVence) {
        day.vence = defaultVence;
        updated += 1;
      }
    }
    return updated;
  }

  // ── Coupons & redemptions (read-only, endpoints 19–23) ──────────────────

  listCoupons(): MockCoupon[] {
    return clone(this.coupons);
  }

  getCoupon(code: string): MockCoupon | null {
    const found = this.coupons.find((coupon) => coupon.code === code);
    return found ? clone(found) : null;
  }

  listRedemptions(): MockRedemption[] {
    return clone(this.redemptions);
  }

  getRedemption(id: string): MockRedemption | null {
    const found = this.redemptions.find((redemption) => redemption.id === id);
    return found ? clone(found) : null;
  }

  /** AC-6.3 content: header row + one row per redemption, ISO 8601 `at`. */
  redemptionsCsv(): string {
    const header = 'id,couponId,redeemedBy,at';
    const rows = this.redemptions.map((row) =>
      [row.id, row.couponId, row.redeemedBy, row.at].join(','),
    );
    return [header, ...rows].join('\n');
  }

  // ── Tenants (endpoints 24–28) ───────────────────────────────────────────

  listTenants(): MockTenant[] {
    return clone(this.tenants);
  }

  getTenant(id: string): MockTenant | null {
    const found = this.tenants.find((tenant) => tenant.id === id);
    return found ? clone(found) : null;
  }

  createTenant(
    payload: Record<string, unknown>,
  ): StoreOk<MockTenant> | StoreErr<'duplicate'> {
    const name = typeof payload['name'] === 'string' ? (payload['name'] as string) : '';
    const id = `tenant-${slugify(name) || 'nuevo'}`;
    if (this.tenants.some((tenant) => tenant.id === id)) {
      return { ok: false, error: 'duplicate' };
    }
    const row: MockTenant = {
      id,
      name,
      plan: typeof payload['plan'] === 'string' ? (payload['plan'] as string) : 'free',
      status: typeof payload['status'] === 'string' ? (payload['status'] as string) : 'active',
      createdAt: new Date().toISOString(),
    };
    this.tenants.push(row);
    return { ok: true, value: clone(row) };
  }

  updateTenant(
    id: string,
    patch: Record<string, unknown>,
  ): StoreOk<MockTenant> | StoreErr<'not_found'> {
    const index = this.tenants.findIndex((tenant) => tenant.id === id);
    if (index === -1) return { ok: false, error: 'not_found' };
    const merged: MockTenant = {
      ...this.tenants[index],
      ...(clone(patch) as Partial<MockTenant>),
      id,
    };
    this.tenants[index] = merged;
    return { ok: true, value: clone(merged) };
  }

  /** AC-7.5: refuses (conflict) while the tenant still has active admins. */
  deleteTenant(id: string): 'deleted' | 'not_found' | 'conflict' {
    const hasActiveAdmin =
      MOCK_AUTH_USERS.some((user) => user.role === 'admin' && user.tenantId === id) ||
      this.superAdmins.some(
        (row) => row.active && row.role === 'admin' && row.tenantId === id,
      );
    if (hasActiveAdmin) return 'conflict';
    const index = this.tenants.findIndex((tenant) => tenant.id === id);
    if (index === -1) return 'not_found';
    this.tenants.splice(index, 1);
    return 'deleted';
  }

  // ── Super admins directory (endpoints 29–33) ────────────────────────────

  listSuperAdmins(): MockAdminDirectoryRow[] {
    return clone(this.superAdmins);
  }

  getSuperAdmin(uid: string): MockAdminDirectoryRow | null {
    const found = this.superAdmins.find((row) => row.uid === uid);
    return found ? clone(found) : null;
  }

  createSuperAdmin(
    payload: Record<string, unknown>,
  ): StoreOk<MockAdminDirectoryRow> | StoreErr<'invalid_tenant' | 'duplicate'> {
    const tenantId = typeof payload['tenantId'] === 'string' ? (payload['tenantId'] as string) : '';
    if (!this.tenants.some((tenant) => tenant.id === tenantId)) {
      return { ok: false, error: 'invalid_tenant' };
    }
    const email = typeof payload['email'] === 'string' ? (payload['email'] as string) : '';
    const local = email.split('@')[0] ?? '';
    const uid = `user-${slugify(local) || 'nuevo'}`;
    if (this.superAdmins.some((row) => row.uid === uid)) {
      return { ok: false, error: 'duplicate' };
    }
    const row: MockAdminDirectoryRow = {
      uid,
      email,
      role: typeof payload['role'] === 'string' ? (payload['role'] as string) : 'admin',
      tenantId,
      active: true,
    };
    this.superAdmins.push(row);
    return { ok: true, value: clone(row) };
  }

  updateSuperAdmin(
    uid: string,
    patch: Record<string, unknown>,
  ): StoreOk<MockAdminDirectoryRow> | StoreErr<'not_found'> {
    const index = this.superAdmins.findIndex((row) => row.uid === uid);
    if (index === -1) return { ok: false, error: 'not_found' };
    const merged: MockAdminDirectoryRow = {
      ...this.superAdmins[index],
      ...(clone(patch) as Partial<MockAdminDirectoryRow>),
      uid,
    };
    this.superAdmins[index] = merged;
    if (merged.active) this.revokedUids.delete(uid);
    return { ok: true, value: clone(merged) };
  }

  /**
   * AC-7.3: deactivates (the audit row stays) and revokes the target's
   * tokens; re-activating through PUT makes the uid valid again.
   */
  deactivateSuperAdmin(uid: string): boolean {
    const row = this.superAdmins.find((entry) => entry.uid === uid);
    if (!row) return false;
    row.active = false;
    this.revokedUids.add(uid);
    return true;
  }

  // ── Upload (endpoint 34 + the FormData POST back) ───────────────────────

  /** S3: `upload_url` points under `apiUrl` so the interceptor also catches it. */
  signUpload(resource: string): Record<string, unknown> {
    const folder = resource || 'campaigns';
    return {
      api_key: MOCK_API_KEY,
      timestamp: Math.floor(Date.now() / 1000),
      signature: `mock-signature-${folder}`,
      folder,
      allowed_formats: ['image/png', 'image/jpeg', 'image/webp'],
      upload_url: `${MOCK_API_BASE}${MOCK_UPLOAD_PATH}`,
    };
  }

  /** Placeholder `secure_url` for the mocked FormData POST. */
  completeUpload(): { secure_url: string } {
    return { secure_url: PLACEHOLDER_UPLOAD_URL };
  }

  // ── Sessions (endpoints 1, 3, 4) ────────────────────────────────────────

  login(email: string, password: string): { token: string; user: MockSessionUser } | null {
    const record = MOCK_AUTH_USERS.find(
      (user) => user.email === email && user.password === password,
    );
    if (!record || this.revokedUids.has(record.id)) return null;
    const token = mockToken(record.role, record.id);
    // A fresh login supersedes any earlier logout of the same credentials.
    this.revokedTokens.delete(token);
    return { token, user: publicUser(record) };
  }

  me(token: string | null): MockSessionUser | null {
    if (!token || this.revokedTokens.has(token)) return null;
    const record = parseMockToken(token);
    if (!record || this.revokedUids.has(record.id)) return null;
    return publicUser(record);
  }

  logout(token: string | null): void {
    if (token) this.revokedTokens.add(token);
  }

  /** Role of a live session, or `null` when the token is dead. */
  sessionRole(token: string | null): MockRole | null {
    return this.me(token)?.role ?? null;
  }
}

/** Same format the auth orchestrator seeds into sessionStorage. */
export function mockToken(role: MockRole, id: string): string {
  return `mock-jwt-${role}-${id}`;
}

function publicUser(record: MockUserRecord): MockSessionUser {
  const { id, email, name, role, tenantId } = record;
  return { id, email, name, role, tenantId };
}

function parseMockToken(token: string): MockUserRecord | null {
  if (!token.startsWith('mock-jwt-')) return null;
  const parts = token.slice('mock-jwt-'.length).split('-');
  const role = parts[0];
  const id = parts.slice(1).join('-');
  if (!role || !id) return null;
  const record = MOCK_AUTH_USERS.find((user) => user.id === id && user.role === role);
  return record ?? null;
}

/** Base URL of the mock upload endpoint intercepted by the HTTP layer. */
export const MOCK_UPLOAD_PATH = '/mock-upload';

/** Opaque API key echoed by the mocked upload signature. */
const MOCK_API_KEY = 'mock-upload-key';

/** Placeholder image returned by the mocked upload POST. */
export const MOCK_UPLOAD_PLACEHOLDER = PLACEHOLDER_UPLOAD_URL;

/** apiUrl without trailing slash, shared with the interceptor. */
export const MOCK_API_BASE = environment.apiUrl.replace(/\/+$/, '');
