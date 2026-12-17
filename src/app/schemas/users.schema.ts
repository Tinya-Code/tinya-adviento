import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Client accounts (`role: 'usuario'`) created by an admin through
 * `POST /auth/register` — name + phone only, no email or password
 * (`RegisterDto`: "Solo nombre y teléfono, sin email ni contraseña.").
 *
 * Visibility rides the `scope: 'tenant'` contract (multitenant-scope S5): a
 * normal admin always sees it, a superadmin only while a `Negocio` is active
 * — it is never one of the superadmin's own views (`tenants`, `super-admins`).
 *
 * Edit and delete are now enabled for clients (users-schema S1 superseded:
 * the user explicitly requested update and delete on the users resource).
 */
export const usersSchema: ResourceSchema = {
  id: 'users',
  label: 'Usuario',
  labelPlural: 'Usuarios',
  kind: 'collection',
  access: {},
  scope: 'tenant',
  uiViews: {
    list: { type: 'list' },
    create: { type: 'form', path: 'new' },
    edit: { type: 'form', path: ':key/edit' },
  },
  endpoint: {
    list: '/admin/users',
    // Edit mode loads the record with api.get() before showing the form.
    get: '/admin/users/{key}',
    create: '/auth/register',
    update: '/admin/users/{key}',
    updateMethod: 'PATCH',
    remove: '/admin/users/{key}',
  },
  keyField: 'id',
  titleField: 'name',
  search: ['name', 'phone'],
  listColumns: [
    { key: 'name', label: 'Nombre' },
    { key: 'phone', label: 'Teléfono' },
    { key: 'status', label: 'Estado', format: 'badge' },
  ],
  actions: [
    {
      id: 'destroy',
      type: 'trigger',
      label: 'Eliminar definitivamente',
      confirmMessage: 'Esta eliminación es irreversible: se borra la cuenta y su identidad de auth. ¿Continuar?',
    },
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
