import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Issued coupons read-only collection (PLAN-FASES §7.4).
 *
 * No create/update/remove endpoints: coupons are issued exclusively by the
 * public open endpoint and redeemed via `/v/:code` or the backend API.
 */
export const couponsSchema: ResourceSchema = {
  id: 'coupons',
  label: 'Cupón',
  labelPlural: 'Cupones',
  kind: 'collection',
  access: {},
  scope: 'tenant',
  uiViews: {
    list: { type: 'list' },
    detail: { type: 'detail', path: ':key' },
  },
  endpoint: {
    list: '/admin/campaigns/current/coupons',
    get: '/admin/campaigns/current/coupons/{key}',
  },
  keyField: 'code',
  titleField: 'code',
  search: ['code'],
  filters: [
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'issued', label: 'Emitido' },
        { value: 'redeemed', label: 'Redimido' },
        { value: 'expired', label: 'Vencido' },
      ],
    },
  ],
  listColumns: [
    { key: 'code', label: 'Código' },
    { key: 'day', label: 'Día', format: 'number' },
    { key: 'status', label: 'Estado', format: 'badge' },
    { key: 'issuedAt', label: 'Emitido', format: 'date' },
    { key: 'expiresAt', label: 'Vence', format: 'date' },
    { key: 'usedAt', label: 'Redimido', format: 'date' },
  ],
  detail: {
    enabled: true,
    headerFields: ['code', 'status', 'issuedAt'],
  },
  actions: [
    {
      id: 'openValidation',
      type: 'navigate',
      label: 'Validar / Canjear',
      urlTemplate: '/v/{code}',
      variant: 'outline',
    },
  ],
  fields: [
    { key: 'code', type: 'readonly-text', label: 'Código', readonly: true, copyable: true, width: 6 },
    { key: 'day', type: 'number', label: 'Día', readonly: true, width: 3 },
    { key: 'status', type: 'text', label: 'Estado', readonly: true, width: 3 },
    { key: 'clientId', type: 'readonly-text', label: 'ID del cliente', readonly: true, width: 6 },
    { key: 'issuedAt', type: 'date', label: 'Fecha de emisión', readonly: true, width: 6 },
    { key: 'expiresAt', type: 'date', label: 'Fecha de expiración', readonly: true, width: 6 },
    { key: 'usedAt', type: 'date', label: 'Fecha de canje', readonly: true, width: 6 },
  ],
};
