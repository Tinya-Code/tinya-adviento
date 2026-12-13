import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { API_URL } from '@tinya-code/gas-admin-ui';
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

  private readonly _activeId = signal<string | null>(null);
  private readonly _options = signal<ScopeOption[]>([]);

  constructor() {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) this._activeId.set(stored);
  }

  async list(
    query: string,
    { cursor, limit }: { cursor?: string; limit: number },
  ): Promise<ScopePage> {
    const params: { [key: string]: string } = {};
    if (query) params['search'] = query;
    if (cursor) params['cursor'] = cursor;
    params['limit'] = String(limit ?? 50);

    const base = this.apiUrl.replace(/\/+$/, '');
    const res = await firstValueFrom(
      this.http.get<{
        items: ScopeOption[];
        nextCursor?: string;
        total: number;
      }>(`${base}/super/tenants`, { params }),
    );

    this._options.set(res.items);
    return { items: res.items, nextCursor: res.nextCursor };
  }

  active(): ScopeOption | null {
    const id = this._activeId();
    if (!id) return null;
    const found = this._options().find((o) => o.id === id);
    return found ?? { id, label: id };
  }

  select(id: string | null): void {
    this._activeId.set(id);
    if (id) {
      sessionStorage.setItem(STORAGE_KEY, id);
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }
}

const STORAGE_KEY = 'gas.admin.activeTenantId';
