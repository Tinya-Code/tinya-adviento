import type { TenantScopedSchema } from './tenant-scoped';

/**
 * Client accounts (`role: 'usuario'`) created by an admin through
 * `POST /auth/register` — name + phone only, no email or password
 * (`RegisterDto`: "Solo nombre y teléfono, sin email ni contraseña.").
 *
 * Visibility rides the app-level `requiresTenant` flag (users-schema S1): a
 * normal admin always sees it, a superadmin only while a `Negocio` is active
 * — it is never one of the superadmin's own views (`tenants`, `super-admins`).
 *
 * Only `list` + `create`: the API exposes no update or delete for clients.
 */
export const usersSchema: TenantScopedSchema = {
  id: 'users',
  label: 'Usuario',
  labelPlural: 'Usuarios',
  kind: 'collection',
  access: { requiresTenant: true },
  uiViews: {
    list: { type: 'list' },
    create: { type: 'form', path: 'new' },
  },
  endpoint: {
    list: '/admin/users',
    create: '/auth/register',
  },
  keyField: 'id',
  titleField: 'name',
  search: ['name', 'phone'],
  listColumns: [
    { key: 'name', label: 'Nombre' },
    { key: 'phone', label: 'Teléfono' },
    { key: 'active', label: 'Activo', format: 'boolean' },
  ],
  fields: [
    {
      key: 'name',
      type: 'text',
      label: 'Nombre',
      required: true,
      width: 6,
    },
    {
      key: 'phone',
      type: 'phone',
      label: 'Teléfono',
      required: true,
      width: 6,
    },
  ],
};
