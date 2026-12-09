import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Redemption audit log (PLAN-FASES §7.4).
 *
 * Read-only collection with `exportCsv` custom endpoint (`redemptions.csv`, L12)
 * replacing the prototype's local cashier CSV export.
 */
export const redemptionsSchema: ResourceSchema = {
  id: 'redemptions',
  label: 'Redemption',
  labelPlural: 'Redemptions',
  kind: 'collection',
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
    { key: 'couponId', label: 'Coupon Code' },
    { key: 'redeemedBy', label: 'Validated By' },
    { key: 'at', label: 'Redeemed At', format: 'date' },
  ],
  detail: {
    enabled: true,
    headerFields: ['couponId', 'redeemedBy', 'at'],
  },
  actions: [
    {
      id: 'exportCsv',
      type: 'export-csv' as 'trigger',
      label: 'Export CSV',
      variant: 'outline',
    },
  ],
  fields: [
    { key: 'id', type: 'readonly-text', label: 'ID', readonly: true, width: 6 },
    { key: 'couponId', type: 'readonly-text', label: 'Coupon Code', readonly: true, copyable: true, width: 6 },
    { key: 'redeemedBy', type: 'readonly-text', label: 'Validated By', readonly: true, width: 6 },
    { key: 'at', type: 'date', label: 'Redeemed At', readonly: true, width: 6 },
  ],
};
