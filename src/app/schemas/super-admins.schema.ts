import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Admin & superadmin accounts collection (PLAN-FASES §7.4 / PLANIFICACION §3).
 */
export const superAdminsSchema: ResourceSchema = {
  id: 'super-admins',
  label: 'Admin Account',
  labelPlural: 'Admin Accounts',
  kind: 'collection',
  access: { roles: ['superadmin'] },
  uiViews: {
    list: { type: 'list' },
    create: { type: 'form', path: 'new' },
    edit: { type: 'form', path: ':key/edit' },
  },
  endpoint: {
    list: '/super/admins',
    get: '/super/admins/{key}',
    create: '/super/admins',
    update: '/super/admins/{key}',
    remove: '/super/admins/{key}',
  },
  keyField: 'uid',
  titleField: 'email',
  search: ['email'],
  filters: [
    { key: 'active', label: 'Active', type: 'boolean' },
  ],
  listColumns: [
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', format: 'badge' },
    { key: 'tenantId', label: 'Tenant ID' },
    { key: 'active', label: 'Active', format: 'boolean' },
  ],
  fields: [
    {
      key: 'uid',
      type: 'readonly-text',
      label: 'User UID',
      readonly: true,
      hiddenOn: 'create',
      width: 6,
    },
    {
      key: 'email',
      type: 'email',
      label: 'Email',
      required: true,
      readonlyOn: 'update',
      width: 6,
    },
    {
      key: 'role',
      type: 'select',
      label: 'Role',
      required: true,
      default: 'admin',
      width: 4,
      options: [
        { value: 'admin', label: 'Admin (Owner)' },
        { value: 'superadmin', label: 'Superadmin' },
      ],
    },
    {
      key: 'tenantId',
      type: 'relation',
      label: 'Tenant',
      required: true,
      source: { resource: 'tenants', labelField: 'name', valueField: 'id' },
      width: 4,
    },
    {
      key: 'active',
      type: 'boolean',
      label: 'Active',
      default: true,
      width: 4,
    },
  ],
};
