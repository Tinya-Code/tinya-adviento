import { Injectable } from '@angular/core';

import { campaignEndISO } from '../../domain/campaign-rules';
import type { CalendarConfig } from '../../domain/campaign.types';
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
  status: string;
  createdAt: string;
}

/** `/super/admins` directory row (doc endpoint 29). */
export interface MockAdminDirectoryRow {
  uid: string;
  email: string;
  role: string;
  tenantId: string;
  status: string;
}

/** Public shape of a session user (doc endpoint 1): never carries a password. */
export interface MockSessionUser {
  id: string;
  email: string;
  name: string;
  role: MockRole;
  tenantId: string;
  /** multi-tenant-links S8 parity: admin sessions carry their campaign slug. */
  campaignSlug?: string;
}

/** `/admin/users` client row (users-schema S3). */
export interface MockClientRow {
  id: string;
  name: string;
  phone: string;
  role: MockRole;
  status: string;
}

/** Body of `POST /auth/register`: `AuthService.register()` returns no phone. */
export interface MockRegisterResponse {
  id: string;
  email: string;
  name: string;
  role: MockRole;
}

export type StoreOk<T> = { ok: true; value: T };
export type StoreErr<E extends string> = { ok: false; error: E };

/** Identity fields the engine never owns: PUT bodies cannot change them. */
const IDENTITY_KEYS = ['id', 'slug', 'status', 'tenantId', 'createdAt'];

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

/** S14: deep merge of campaign config patches. Body leaf wins, omitted
 * nested keys survive, arrays are replaced wholesale, `null` is a value. */
function mergeDeepConfig(
  base: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = mergeDeepConfig(result[key] as Record<string, unknown>, value);
    } else {
      result[key] = value;
    }
  }
  return result;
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
  private readonly campaign: {
    id: string;
    slug: string;
    status: string;
    tenantId: string;
    config: Record<string, unknown>;
  } = (() => {
    const seed = campaignSeed as unknown as {
      id: string;
      slug: string;
      status: string;
      tenantId?: string;
      config: Record<string, unknown>;
    };
    return {
      id: seed.id,
      slug: seed.slug,
      status: seed.status,
      tenantId: seed.tenantId ?? 'tenant-estilo-norte',
      config: clone(seed.config),
    };
  })();

  private readonly dashboard = clone(dashboardSeed) as Record<string, number>;
  private readonly days: MockDay[] = clone(daysSeed) as MockDay[];
  private readonly coupons: MockCoupon[] = clone(couponsSeed) as MockCoupon[];
  private readonly redemptions: MockRedemption[] = clone(redemptionsSeed) as MockRedemption[];
  private readonly tenants: MockTenant[] = clone(tenantsSeed) as MockTenant[];
  private readonly superAdmins: MockAdminDirectoryRow[] = clone(superAdminsSeed) as MockAdminDirectoryRow[];
  /** Client accounts behind `GET /admin/users` (users-schema S3). */
  private readonly clients: MockClientRow[] = MOCK_AUTH_USERS.filter(
    (user) => user.role === 'usuario',
  ).map((user) => ({
    id: user.id,
    name: user.name,
    phone: user.phone ?? '',
    role: user.role,
    status: user.status ?? 'active',
  }));

  /** Tokens invalidated by `POST /auth/logout`. */
  private readonly revokedTokens = new Set<string>();
  /** Uids invalidated by `DELETE /super/admins/:key` (AC-7.3) and the
   *  client logical delete `DELETE /admin/users/:key` (S8). */
  private readonly revokedUids = new Set<string>();

  // ── Dashboard & campaign ────────────────────────────────────────────────

  getDashboard(): Record<string, unknown> {
    return {
      ...clone(this.dashboard),
      campaignSlug: this.campaign.slug,
    };
  }

  /**
   * Campaign document: identity at top level + nested `config`. Mirrors the
   * real API's `CampaignDocument` (`GET/PUT /admin/campaigns/current`), which
   * `campaignSchema.endpoint.responseUnwrap: { dataKey: 'config' }` expects.
   */
  getCampaign(): Record<string, unknown> {
    const { id, slug, status, config } = this.campaign;
    // The real API injects status and slug into `config` on read
    // (admin-campaign.service.getCurrentCampaign): the admin form reads
    // `config.status` and `config.slug`, never storing them in `config` (S4).
    return { id, slug, status, config: { ...clone(config), status, slug } };
  }

  updateCampaign(
    patch: Record<string, unknown>,
  ): StoreOk<Record<string, unknown>> | StoreErr<'forbidden_fields' | 'invalid_status'> {
    // Same contract as the real API: `{ config, status? }` wrapper or a
    // direct config body (`body.config ?? body`), with `status` pulled out
    // of the candidate, validated and written at the top level — the
    // persisted config never carries a status key (S4).
    const rawCandidate = (
      isPlainObject(patch['config']) ? patch['config'] : patch
    ) as Record<string, unknown>;
    if (this.hasForbiddenFields(rawCandidate)) {
      return { ok: false, error: 'forbidden_fields' };
    }
    const { status: candidateStatus, slug: _ignoredSlug, ...configCandidate } = rawCandidate;
    const rawStatus = patch['status'] ?? candidateStatus;
    if (
      rawStatus !== undefined &&
      rawStatus !== 'draft' &&
      rawStatus !== 'live' &&
      rawStatus !== 'paused'
    ) {
      return { ok: false, error: 'invalid_status' };
    }
    // S14: deep merge (body leaf wins, omitted nested keys survive, arrays
    // replaced wholesale, `null` is a value). A shallow spread would wipe the
    // fixed `diseno` and `negocio.prefijo` on the first save.
    const previousNombre = this.nombreDeNegocio();
    const merged = mergeDeepConfig(this.campaign.config, configCandidate);
    for (const [key, value] of Object.entries(merged)) {
      if (IDENTITY_KEYS.includes(key)) continue;
      this.campaign.config[key] = clone(value);
    }
    if (rawStatus !== undefined) {
      this.campaign.status = rawStatus;
    }
    // S9: when the merged config changes negocio.nombre, propagate to the
    // matching tenants row (found by the campaign's tenantId). No change to
    // nombre -> no tenants write; logo and every other key stay campaign-only.
    const mergedNombre = this.nombreDeNegocio();
    if (
      typeof mergedNombre === 'string' &&
      mergedNombre !== previousNombre &&
      this.campaign.tenantId
    ) {
      const tenantIndex = this.tenants.findIndex((tenant) => tenant.id === this.campaign.tenantId);
      if (tenantIndex !== -1) {
        this.tenants[tenantIndex] = { ...this.tenants[tenantIndex], name: mergedNombre };
      }
    }
    return { ok: true, value: this.getCampaign() };
  }

  /** config.negocio.nombre as a string, or undefined when absent or not an object. */
  private nombreDeNegocio(): string | undefined {
    const negocio = this.campaign.config['negocio'];
    return isPlainObject(negocio) ? (negocio['nombre'] as string | undefined) : undefined;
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

  /** AC-5.3: applies the campaign's last day (`campaignEndISO`) to coupon
   * days; counts only changes. */
  applyDeadline(): number {
    const calendario = this.campaign.config['calendario'] as CalendarConfig;
    const defaultVence = campaignEndISO(calendario);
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
    const previousName = this.tenants[index].name;
    const merged: MockTenant = {
      ...this.tenants[index],
      ...(clone(patch) as Partial<MockTenant>),
      id,
    };
    this.tenants[index] = merged;
    // S9: a rename propagates to the campaign's config.negocio.nombre only
    // when the renamed tenant is the campaign's own tenant. Deep-set the
    // single key; never replace the whole config (logo, prefijo... survive).
    const namePatch = patch['name'];
    if (
      typeof namePatch === 'string' &&
      namePatch !== previousName &&
      id === this.campaign.tenantId
    ) {
      this.campaign.config = {
        ...this.campaign.config,
        negocio: {
          ...(this.campaign.config['negocio'] as Record<string, unknown>),
          nombre: namePatch,
        },
      };
    }
    return { ok: true, value: clone(merged) };
  }

  /**
   * S6 logical delete: flag the tenant as `suspended`, never splice it.
   * Mirrors `DELETE /super/tenants/:key` on the API (data survives,
   * reversible via PATCH status=active; no active-admin conflict guard).
   */
  deleteTenant(id: string): 'deleted' | 'not_found' {
    const index = this.tenants.findIndex((tenant) => tenant.id === id);
    if (index === -1) return 'not_found';
    this.tenants[index] = { ...this.tenants[index], status: 'suspended' };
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
      status: 'active',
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
    if (merged.status === 'active') this.revokedUids.delete(uid);
    return { ok: true, value: clone(merged) };
  }

  /**
   * AC-7.3: suspends (the audit row stays) and revokes the target's
   * tokens; re-activating through PUT makes the uid valid again.
   */
  deactivateSuperAdmin(uid: string): boolean {
    const row = this.superAdmins.find((entry) => entry.uid === uid);
    if (!row) return false;
    row.status = 'suspended';
    this.revokedUids.add(uid);
    return true;
  }

  /** Permanent deletion of a client account: removes the row and kills its
   *  auth identity (revoked uid) so it can never log in again. */
  destroyClient(id: string): boolean {
    const index = this.clients.findIndex((row) => row.id === id);
    if (index === -1) return false;
    this.clients.splice(index, 1);
    this.revokedUids.add(id);
    return true;
  }

  /** Permanent deletion of a super admin: removes the directory row and kills
   *  its auth identity (revoked uid) so it can never log in again. */
  destroySuperAdmin(uid: string): boolean {
    const index = this.superAdmins.findIndex((row) => row.uid === uid);
    if (index === -1) return false;
    this.superAdmins.splice(index, 1);
    this.revokedUids.add(uid);
    return true;
  }

  // ── Client accounts (users-schema S3) ──────────────────────────────────

  /** Clients only (`role: 'usuario'`), sorted by name like the real API. */
  listUsers(): MockClientRow[] {
    return clone(this.clients).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Logical delete of a client account: flags `suspended`, never splices.
   *  Revokes the uid too — auth resolves from `MOCK_AUTH_USERS`, so the row
   *  alone would leave issued sessions alive and login open (S8 parity). */
  suspendClient(id: string): boolean {
    const row = this.clients.find((row) => row.id === id);
    if (!row) return false;
    row.status = 'suspended';
    this.revokedUids.add(id);
    return true;
  }

  /**
   * Mirrors `AuthService.register()`: the document stores name + phone with
   * `role: 'usuario'`, and the caller gets the same `{ id, email, name, role }`
   * body the real API returns — no phone in the response.
   */
  registerUser(name: string, phone: string): MockRegisterResponse {
    let sequence = this.clients.length + 1;
    while (this.clients.some((row) => row.id === `user-cliente-${sequence}`)) {
      sequence += 1;
    }
    const id = `user-cliente-${sequence}`;
    this.clients.push({ id, name, phone, role: 'usuario', status: 'active' });
    return { id, email: '', name, role: 'usuario' };
  }

  // ── Sessions (endpoints 1, 3, 4) ────────────────────────────────────────

  login(email: string, password: string): { token: string; user: MockSessionUser } | null {
    const record = MOCK_AUTH_USERS.find(
      (user) => user.email === email && user.password === password,
    );
    if (
      !record ||
      this.revokedUids.has(record.id) ||
      (record.status ?? 'active') === 'suspended'
    )
      return null;
    const token = mockToken(record.role, record.id);
    // A fresh login supersedes any earlier logout of the same credentials.
    this.revokedTokens.delete(token);
    return { token, user: this.sessionUser(record) };
  }

  me(token: string | null): MockSessionUser | null {
    if (!token || this.revokedTokens.has(token)) return null;
    const record = parseMockToken(token);
    if (
      !record ||
      this.revokedUids.has(record.id) ||
      (MOCK_AUTH_USERS.find((u) => u.id === record.id)?.status ?? 'active') ===
        'suspended'
    )
      return null;
    return this.sessionUser(record);
  }

  /**
   * multi-tenant-links S8 parity: like the API's `enrichSessionUser`, admin
   * sessions of the campaign's tenant carry `campaignSlug`; everyone else
   * passes through unchanged.
   */
  private sessionUser(record: MockUserRecord): MockSessionUser {
    const user = publicUser(record);
    if (record.role !== 'admin' || record.tenantId !== this.campaign.tenantId) {
      return user;
    }
    return { ...user, campaignSlug: this.campaign.slug };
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

/** apiUrl without trailing slash, shared with the interceptor. */
export const MOCK_API_BASE = environment.apiUrl.replace(/\/+$/, '');
