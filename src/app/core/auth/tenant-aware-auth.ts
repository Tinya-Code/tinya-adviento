import { inject, Injectable } from '@angular/core';
import { AuthService } from '@tinya-code/gas-admin-ui';

import { TenantContext } from '../tenant/tenant-context.service';

/**
 * `AuthService` decorator for the superadmin shell.
 *
 * Overrides `canAccess` so that a schema carrying `access.requiresTenant`
 * is inaccessible to a superadmin with no active tenant; everything else
 * (including all non-superadmin admins, and all schemas without
 * `requiresTenant`) falls through to `super.canAccess(access)` unchanged.
 *
 * The base signature is kept exactly so the override type-checks; the
 * `access` param is cast internally to read the app-level `requiresTenant`
 * flag, which the engine's `ResourceAccess` type does not declare.
 */
@Injectable()
export class TenantAwareAuthService extends AuthService {
  private readonly tenant = inject(TenantContext);

  override canAccess(access: { requires?: string; roles?: string[] }): boolean {
    const scoped =
      access &&
      Boolean(
        (access as { requiresTenant?: boolean }).requiresTenant,
      ) &&
      this.role() === 'superadmin' &&
      !this.tenant.activeId();
    if (scoped) return false;
    return super.canAccess(access);
  }
}
