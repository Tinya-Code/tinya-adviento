import type { TenantScopedSchema } from './tenant-scoped';

/**
 * Redemption audit log (PLAN-FASES §7.4).
 *
 * Read-only collection with `exportCsv` custom endpoint (`redemptions.csv`, L12)
 * replacing the prototype's local cashier CSV export.
 */
export const redemptionsSchema: TenantScopedSchema = {
  id: 'redemptions',
  label: 'Canje',
  labelPlural: 'Canjes',
  kind: 'collection',
  access: { requiresTenant: true },
  uiViews: {
    list: { type: 'list' },
    detail: { type: 'detail', path: ':key' },
  },
  endpoint: {
    list: '/admin/campaigns/current/redemptions',
    get: '/admin/campaigns/current/redemptions/{key}',
  },
  customEndpoints: {
    exportCsv: {
      name: 'exportCsv',
      method: 'GET',
      path: '/admin/campaigns/current/redemptions.csv',
    },
  },
  keyField: 'id',
  titleField: 'couponId',
  search: ['couponId', 'redeemedBy'],
  listColumns: [
    { key: 'couponId', label: 'Código de cupón' },
    { key: 'redeemedBy', label: 'Validado por' },
    { key: 'at', label: 'Fecha de canje', format: 'date' },
  ],
  detail: {
    enabled: true,
    headerFields: ['couponId', 'redeemedBy', 'at'],
  },
  actions: [
    {
      id: 'exportCsv',
      type: 'export-csv' as 'trigger',
      label: 'Exportar CSV',
      variant: 'outline',
    },
  ],
  fields: [
    { key: 'id', type: 'readonly-text', label: 'ID', readonly: true, width: 6 },
    { key: 'couponId', type: 'readonly-text', label: 'Código de cupón', readonly: true, copyable: true, width: 6 },
    { key: 'redeemedBy', type: 'readonly-text', label: 'Validado por', readonly: true, width: 6 },
    { key: 'at', type: 'date', label: 'Fecha de canje', readonly: true, width: 6 },
  ],
};
