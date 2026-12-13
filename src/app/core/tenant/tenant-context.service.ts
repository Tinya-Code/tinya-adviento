import { computed, inject, Injectable, signal } from '@angular/core';

/**
 * Session-level active-tenant context.
 *
 * Mirrors `AuthService`'s sessionStorage habit (`SESSION_TOKEN_KEY`-style
 * key): the active tenant id lives in `sessionStorage` so it survives a page
 * reload but dies when the tab closes. Only the superadmin's selector writes
 * it; normal admins never have it, so their requests keep flowing with the
 * token-derived tenant.
 */
@Injectable({ providedIn: 'root' })
export class TenantContext {
  private readonly storage = sessionStorage;
  private readonly KEY = 'gas.admin.activeTenantId';

  /** Currently active tenant id, or `null` when none is selected. */
  activeTenantId = signal<string | null>(this.storage.getItem(this.KEY) ?? null);

  /** Read-only view of the active tenant id. */
  activeId = computed(() => this.activeTenantId());

  /** Select a tenant and persist it at session level. */
  set(id: string): void {
    this.activeTenantId.set(id);
    this.storage.setItem(this.KEY, id);
  }

  /** Clear the active tenant (selection removed). */
  clear(): void {
    this.activeTenantId.set(null);
    this.storage.removeItem(this.KEY);
  }
}
