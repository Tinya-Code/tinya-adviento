import { effect, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { API_URL, AuthService, ScopeState } from '@tinya-code/gas-admin-ui';
import type { ScopeOption, ScopePage, ScopeProvider } from '@tinya-code/gas-admin-ui';

/**
 * ScopeProvider de la app (multitenant-scope S3).
 *
 * Lista de negocios server-side contra `GET /super/tenants?search=&limit=&cursor=`,
 * selección vigente persistida en sessionStorage (`gas.admin.activeTenantId`).
 */
@Injectable({ providedIn: 'root' })
export class AppScopeProvider implements ScopeProvider {
  /** Identificador del proveedor: se usa para `?tenantId=` en el transporte (S4). */
  readonly id = 'tenant';
  /** Etiqueta mostrada en el switcher de la sidebar (S3). */
  readonly label = 'Negocio';

  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  /** Sesión del admin: única dueña del token (Bearer contra `/super/*`). */
  private readonly auth = inject(AuthService);
  private readonly scopeState = inject(ScopeState);

  private readonly _activeId = signal<string | null>(null);
  private readonly _options = signal<ScopeOption[]>([]);

  constructor() {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored && this.auth.token()) {
      this._activeId.set(stored);
    } else if (stored) {
      sessionStorage.removeItem(STORAGE_KEY);
    }

    // Clear persisted tenant selection when the admin session ends (logout or expiration)
    // so a subsequent login starts clean without a stale locked scope.
    let hadSession = Boolean(this.auth.token()) || this.auth.isAuthenticated();
    effect(() => {
      const hasSession = Boolean(this.auth.token()) || this.auth.isAuthenticated();
      if (hasSession) {
        hadSession = true;
      } else if (hadSession) {
        hadSession = false;
        this._activeId.set(null);
        this._options.set([]);
        sessionStorage.removeItem(STORAGE_KEY);
        this.scopeState.bump();
      }
    });
  }

  /**
   * Scope fijo del admin normal (dueño): su `tenantId` de sesión. El
   * switcher es superadmin-only (`GET /super/tenants` → 403), así que sin
   * esto el dueño nunca puede establecer scope y `withScopeAttach` falla
   * ruidoso en todo recurso `scope: 'tenant'` (tenant-scoping S6).
   * `null` → flujo switcher normal (superadmin o sesión sin tenant).
   */
  private get ownTenantId(): string | null {
    return this.ownTenant?.id ?? null;
  }

  /**
   * Opción del dueño con label = nombre del negocio (S8): las respuestas de
   * auth traen `tenants/{tenantId}.name` como `tenantName`; sin él (docs
   * pre-existentes) se cae al id crudo. El switcher nunca muestra el id
   * cuando la sesión trae el nombre.
   */
  private get ownTenant(): ScopeOption | null {
    if (this.auth.role() === 'superadmin') return null;
    const user = this.auth.user() as
      | (Record<string, unknown> & { tenantId?: string; tenantName?: string })
      | null;
    const tenantId = typeof user?.tenantId === 'string' ? user.tenantId.trim() : '';
    if (!tenantId) return null;
    const name =
      typeof user?.tenantName === 'string' ? user.tenantName.trim() : '';
    return { id: tenantId, label: name || tenantId };
  }

  async list(
    query: string,
    { cursor, limit }: { cursor?: string; limit: number },
  ): Promise<ScopePage> {
    const own = this.ownTenant;
    if (own) {
      this._options.set([own]);
      return { items: [own] };
    }

    const params: { [key: string]: string } = {};
    if (query) params['search'] = query;
    if (cursor) params['cursor'] = cursor;
    params['limit'] = String(limit ?? 50);

    const base = this.apiUrl.replace(/\/+$/, '');
    // `GET /super/tenants` está tras SessionAuthGuard + RolesGuard
    // (`@Roles('superadmin')`): sin Bearer el backend devuelve 401 y el
    // switcher nunca carga (R3-SCOPE-BEARER).
    const token = this.auth.token();
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
    const res = await firstValueFrom(
      this.http.get<{
        data: TenantRecord[];
        meta: { total: number; nextCursor: string | null };
      }>(`${base}/super/tenants`, { params, headers }),
    );

    // El backend devuelve `TenantRecord {id, name, ...}` envuelto en el sobre
    // `{ data, meta:{ total, nextCursor } }` (S7); el contrato del switcher
    // es `ScopeOption {id, label, monogram?}`. Sin este mapeo
    // `option.label` llegaba undefined y `monogram()` reventaba con
    // `Cannot read properties of undefined (reading 'split')` al cambiar
    // de tenant. Nombre ausente/vacío → fallback al id (nunca undefined).
    const items: ScopeOption[] = res.data.map((tenant) => ({
      id: tenant.id,
      label: tenant.name?.trim() || tenant.id,
    }));
    this._options.set(items);
    // `ScopePage.nextCursor` es `string | undefined`: `null` (última página)
    // se normaliza a `undefined` para el consumidor del paquete.
    return { items, nextCursor: res.meta.nextCursor ?? undefined };
  }

  active(): ScopeOption | null {
    const own = this.ownTenant;
    if (own) return own;
    const id = this._activeId();
    if (!id) return null;
    const found = this._options().find((o) => o.id === id);
    return found ?? { id, label: id };
  }

  select(id: string | null): void {
    // Scope fijo del dueño: no se puede mover a otro negocio.
    if (this.ownTenantId) return;
    this._activeId.set(id);
    if (id) {
      sessionStorage.setItem(STORAGE_KEY, id);
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }
}

const STORAGE_KEY = 'gas.admin.activeTenantId';

/** Forma cruda de `GET /super/tenants` (super-tenants.service.TenantRecord). */
interface TenantRecord {
  id: string;
  name?: string;
  status?: string;
  createdAt?: string;
}

// ── Handle de módulo (multitenant-scope R2-DI-CONTEXT) ──────────────────
// `provideGasAdmin({ scope: { provider } })` se evalúa a nivel de módulo,
// fuera de contexto de inyección, así que NO puede ser `new AppScopeProvider()`
// (NG0203: `inject()` en initializers de campo). El handle de abajo se crea
// sin inyección y delega en la instancia real, que sí se construye dentro
// de contexto de inyección vía la factory de `SCOPE_PROVIDER` en
// `app.config.ts` (patrón "later registration wins").

let delegate: AppScopeProvider | null = null;

/** Adjunta la instancia real sobre la que delega el handle. */
export function attachAppScopeProvider(provider: AppScopeProvider): void {
  delegate = provider;
}

/** Instancia real; falla ruidoso si la factory aún no la adjuntó. */
export function resolveScopeProvider(): AppScopeProvider {
  if (!delegate) {
    throw new Error(
      '[tinya-adviento] AppScopeProvider no adjunto: falta la factory de SCOPE_PROVIDER en app.config.ts.',
    );
  }
  return delegate;
}

/**
 * Puerto declarado en `scope.provider` (S4). Se evalúa a nivel de módulo y
 * sólo traduce cada llamada a la instancia inyectada.
 */
export const appScopeHandle: ScopeProvider = {
  get id(): string {
    return resolveScopeProvider().id;
  },
  get label(): string {
    return resolveScopeProvider().label;
  },
  list: (query, page) => resolveScopeProvider().list(query, page),
  active: () => resolveScopeProvider().active(),
  select: (id) => resolveScopeProvider().select(id),
};
