import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Admin & superadmin accounts collection (PLAN-FASES §7.4 / PLANIFICACION §3).
 */
export const superAdminsSchema: ResourceSchema = {
  id: 'super-admins',
  label: 'Cuenta de Admin',
  labelPlural: 'Cuentas de Admin',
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
    { key: 'active', label: 'Activo', type: 'boolean' },
  ],
  listColumns: [
    { key: 'email', label: 'Correo electrónico' },
    { key: 'role', label: 'Rol', format: 'badge' },
    { key: 'tenantId', label: 'ID del arrendatario' },
    { key: 'active', label: 'Activo', format: 'boolean' },
  ],
  fields: [
    {
      key: 'uid',
      type: 'readonly-text',
      label: 'UID de usuario',
      readonly: true,
      hiddenOn: 'create',
      width: 6,
    },
    {
      key: 'email',
      type: 'email',
      label: 'Correo electrónico',
      required: true,
      readonlyOn: 'update',
      width: 6,
    },
    {
      key: 'role',
      type: 'select',
      label: 'Rol',
      required: true,
      default: 'admin',
      width: 4,
      options: [
        { value: 'admin', label: 'Admin (Dueño)' },
        { value: 'superadmin', label: 'Superadmin' },
      ],
    },
    {
      key: 'tenantId',
      type: 'relation',
      label: 'Arrendatario',
      required: true,
      source: { resource: 'tenants', labelField: 'name', valueField: 'id' },
      width: 4,
    },
    {
      key: 'active',
      type: 'boolean',
      label: 'Activo',
      default: true,
      width: 4,
    },
  ],
};
