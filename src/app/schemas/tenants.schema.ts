import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Tenants management collection for superadmins (PLAN-FASES §7.4 / PLANIFICACION §3).
 */
export const tenantsSchema: ResourceSchema = {
  id: 'tenants',
  label: 'Negocio',
  labelPlural: 'Negocios',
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
    updateMethod: 'PATCH',
    remove: '/super/tenants/{key}',
  },
  keyField: 'id',
  titleField: 'name',
  search: ['name'],
  filters: [
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'active', label: 'Activo' },
        { value: 'suspended', label: 'Suspendido' },
      ],
    },
  ],
  listColumns: [
    { key: 'name', label: 'Nombre del negocio' },
    { key: 'status', label: 'Estado', format: 'badge' },
    { key: 'createdAt', label: 'Creado', format: 'date' },
  ],
  fields: [
    {
      key: 'id',
      type: 'readonly-text',
      label: 'ID del negocio',
      readonly: true,
      // S3: hidden in every mode — `hidden()` keeps it out of buildPayload,
      // so an update body never re-sends the identity the `:key` path
      // already carries (the API DTO rejects it with forbidNonWhitelisted).
      hiddenOn: 'always',
      width: 6,
    },
    {
      key: 'name',
      type: 'text',
      label: 'Nombre del negocio',
      required: true,
      validators: { minLength: 2, maxLength: 120 },
      width: 6,
    },
    {
      key: 'status',
      type: 'select',
      label: 'Estado',
      required: true,
      default: 'active',
      width: 6,
      options: [
        { value: 'active', label: 'Activo' },
        { value: 'suspended', label: 'Suspendido' },
      ],
    },
    {
      key: 'createdAt',
      type: 'readonly-text',
      label: 'Fecha de creación',
      readonly: true,
      hiddenOn: 'create',
      width: 6,
    },
  ],
};
