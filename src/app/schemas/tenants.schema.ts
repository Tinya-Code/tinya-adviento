import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Tenants management collection for superadmins (PLAN-FASES §7.4 / PLANIFICACION §3).
 */
export const tenantsSchema: ResourceSchema = {
  id: 'tenants',
  label: 'Tenant',
  labelPlural: 'Tenants',
  kind: 'collection',
  access: { roles: ['superadmin'] },
  uiViews: {
    list: { type: 'list' },
    create: { type: 'form', path: 'new' },
    edit: { type: 'form', path: ':key/edit' },
  },
  endpoint: {
    list: '/super/tenants',
    get: '/super/tenants/{key}',
    create: '/super/tenants',
    update: '/super/tenants/{key}',
    remove: '/super/tenants/{key}',
  },
  keyField: 'id',
  titleField: 'name',
  search: ['name'],
  filters: [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'suspended', label: 'Suspended' },
      ],
    },
  ],
  listColumns: [
    { key: 'name', label: 'Business Name' },
    { key: 'plan', label: 'Plan', format: 'badge' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'createdAt', label: 'Created', format: 'date' },
  ],
  fields: [
    {
      key: 'id',
      type: 'readonly-text',
      label: 'Tenant ID',
      readonly: true,
      hiddenOn: 'create',
      width: 6,
    },
    {
      key: 'name',
      type: 'text',
      label: 'Business Name',
      required: true,
      validators: { minLength: 2, maxLength: 120 },
      width: 6,
    },
    {
      key: 'plan',
      type: 'select',
      label: 'Plan',
      required: true,
      default: 'pro',
      width: 6,
      options: [
        { value: 'free', label: 'Free' },
        { value: 'pro', label: 'Pro' },
        { value: 'enterprise', label: 'Enterprise' },
      ],
    },
    {
      key: 'status',
      type: 'select',
      label: 'Status',
      required: true,
      default: 'active',
      width: 6,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'suspended', label: 'Suspended' },
      ],
    },
    {
      key: 'createdAt',
      type: 'date',
      label: 'Created At',
      readonly: true,
      hiddenOn: 'create',
      width: 6,
    },
  ],
};
