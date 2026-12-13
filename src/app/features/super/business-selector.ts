import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, AuthService } from '@tinya-code/gas-admin-ui';

import { TenantContext } from '../../core/tenant/tenant-context.service';
import { schemas } from '../../schemas/registry';
import { tenantsSchema } from '../../schemas/tenants.schema';

/**
 * Tenant ("Negocio") selector for the superadmin shell.
 *
 * Renders only for `superadmin`. Loads tenants from the `tenants` schema
 * endpoint via the engine's `ApiService`, shows a "Negocio" label with an
 * empty «Sin negocio» option, and writes the choice to `TenantContext`.
 * Clearing the selection while on a `requiresTenant` route navigates to
 * `/super/tenants` so no tenant-scoped view stays open without a tenant.
 */
@Component({
  standalone: true,
  selector: 'app-business-selector',
  imports: [CommonModule, FormsModule],
  templateUrl: './business-selector.html',
})
export class BusinessSelectorComponent {
  private readonly api = inject(ApiService);
  private readonly tenant = inject(TenantContext);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly tenants = signal<{ id: string; name: string }[]>([]);
  readonly loading = signal(false);
  selected = this.tenant.activeId();

  constructor() {
    if (this.auth.role() !== 'superadmin') return;
    this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const items = await firstValueFrom(this.api.list(tenantsSchema.endpoint));
      const list = (items as { id: string; name: string }[] ?? []).map((t) => ({
        id: t.id,
        name: t.name,
      }));
      this.tenants.set(list);
    } finally {
      this.loading.set(false);
    }
  }

  onChange(value: string): void {
    if (!value) {
      this.tenant.clear();
      this.selected = null;
      if (this.onScopedRoute()) this.router.navigateByUrl('/super/tenants');
      return;
    }
    this.tenant.set(value);
    this.selected = value;
  }

  private onScopedRoute(): boolean {
    const segments = this.router.url.split('/').filter(Boolean);
    const superIndex = segments.indexOf('super');
    const resource = segments[superIndex + 1];
    return Boolean(resource) && requiresTenantIds().includes(resource);
  }
}

function requiresTenantIds(): string[] {
  return schemas
    .filter((s) => Boolean((s as { access?: { requiresTenant?: boolean } }).access?.requiresTenant))
    .map((s) => s.id);
}
