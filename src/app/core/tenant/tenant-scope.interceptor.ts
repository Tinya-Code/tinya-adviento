import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';

import { TenantContext } from './tenant-context.service';
import { schemas } from '../../schemas/registry';

/**
 * Scopes requests to `requiresTenant` resources by the active tenant.
 *
 * A no-op unless `TenantContext.activeId()` is set (only the superadmin's
 * selector can set it) and the request targets an endpoint of a
 * `requiresTenant` schema. Endpoint prefixes are derived from the registry —
 * never hardcoded — and `/super/tenants` / `/super/admins` (the superadmin's
 * own views, including the selector's data source) are never scoped.
 */
export const tenantScopeInterceptor: HttpInterceptorFn = (req, next) => {
  const tenantContext = inject(TenantContext);
  const activeId = tenantContext.activeId();
  if (!activeId) return next(req);

  const configured = inject(API_URL, { optional: true });
  const base = (configured ?? '').replace(/\/+$/, '');
  const rawPath = req.url.slice(base.length);
  const path = (rawPath.split('?')[0].split('#')[0] || '/');

  const scoped = scopedEndpointPrefixes().some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
  if (!scoped) return next(req);

  const params = req.params.set('tenantId', activeId);
  return next(req.clone({ params }));
};

function scopedEndpointPrefixes(): string[] {
  return schemas
    .filter((schema) => {
      const access = (schema as { access?: { requiresTenant?: boolean } }).access;
      return Boolean(access?.requiresTenant);
    })
    .flatMap((schema) =>
      Object.values(schema.endpoint).filter((value): value is string => typeof value === 'string'),
    )
    .map((endpoint: string) => endpoint.replace(/{[^}]+}/g, '').replace(/\/+$/, ''))
    .filter((value, index, self) => self.indexOf(value) === index);
}
