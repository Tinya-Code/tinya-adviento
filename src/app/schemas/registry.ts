import type { ResourceSchema } from '@tinya-code/gas-admin-ui';
import { campaignSchema } from './campaign.schema';
import { couponsSchema } from './coupons.schema';
import { dashboardSchema } from './dashboard.schema';
import { daysSchema } from './days.schema';
import { redemptionsSchema } from './redemptions.schema';
import { superAdminsSchema } from './super-admins.schema';
import { tenantsSchema } from './tenants.schema';
import { usersSchema } from './users.schema';

/**
 * Ordered admin catalog: drives the sidebar menu and `/admin/:resource` routes.
 * `tenants` and `super-admins` carry `access: { roles: ['superadmin'] }` so
 * regular admins never see them in the menu or access them; `users`, `campaign`,
 * `days`, `coupons` and `redemptions` declare `scope: 'tenant'` so they are
 * gated behind an active scope (multitenant-scope S5).
 */
export const schemas: ResourceSchema[] = [
  dashboardSchema,
  campaignSchema,
  daysSchema,
  couponsSchema,
  redemptionsSchema,
  usersSchema,
  tenantsSchema,
  superAdminsSchema,
];
