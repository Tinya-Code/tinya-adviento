import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * A `ResourceSchema` whose `access` may additionally declare `requiresTenant`.
 *
 * Resources that carry `access: { requiresTenant: true }` are hidden from the
 * superadmin shell until an active tenant is selected, and every request they
 * trigger is filtered by `tenantId` at the HTTP layer. They remain assignable
 * to `ResourceSchema` for the registry — `access` keeps its `requires`/`roles`
 * shape plus the app-level `requiresTenant` flag.
 */
export type TenantScopedSchema = Omit<ResourceSchema, 'access'> & {
  access?: NonNullable<ResourceSchema['access']> & { requiresTenant?: boolean };
};
