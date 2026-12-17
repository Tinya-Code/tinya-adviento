import type { FieldSchema, ResourceSchema } from '@tinya-code/gas-admin-ui';
// Registers the custom `password` field renderer (module scope, see the file).
import './password-field';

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
    updateMethod: 'PATCH',
    remove: '/super/admins/{key}',
  },
  actions: [
    {
      id: 'destroy',
      type: 'trigger',
      label: 'Eliminar definitivamente',
      confirmMessage: 'Esta eliminación es irreversible: se borra la cuenta y su identidad de auth. ¿Continuar?',
    },
  ],
  keyField: 'uid',
  titleField: 'email',
  search: ['email'],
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
    { key: 'email', label: 'Correo electrónico' },
    { key: 'role', label: 'Rol', format: 'badge' },
    { key: 'tenantId', label: 'ID del negocio' },
    { key: 'status', label: 'Estado', format: 'badge' },
  ],
  fields: [
    {
      key: 'uid',
      type: 'readonly-text',
      label: 'UID de usuario',
      readonly: true,
      // S3: hidden in every mode — `hidden()` keeps it out of buildPayload,
      // so an update body never re-sends the identity the `:key` path
      // already carries (the API DTO rejects it with forbidNonWhitelisted).
      hiddenOn: 'always',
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
      // `password` is not part of the library's FieldSchema union; the renderer
      // is registered by `password-field.ts` via the custom-render contract.
      // Two fields share the key with complementary `hiddenOn` so exactly one
      // is live per mode (create: required; update: optional rotation).
      key: 'password',
      type: 'password',
      label: 'Contraseña',
      help: 'Contraseña con la que el administrador iniciará sesión. Solo se envía al crear la cuenta.',
      required: true,
      hiddenOn: 'update',
      width: 6,
    } as unknown as FieldSchema,
    {
      key: 'password',
      type: 'password',
      label: 'Nueva contraseña',
      help: 'Dejarla vacía mantiene la contraseña actual.',
      required: false,
      hiddenOn: 'create',
      width: 6,
    } as unknown as FieldSchema,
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
      label: 'Negocio',
      required: true,
      source: { resource: 'tenants', labelField: 'name', valueField: 'id' },
      width: 4,
    },
    {
      key: 'status',
      type: 'select',
      label: 'Estado',
      required: true,
      default: 'active',
      hiddenOn: 'create',
      width: 4,
      options: [
        { value: 'active', label: 'Activo' },
        { value: 'suspended', label: 'Suspendido' },
      ],
    },
  ],
};
