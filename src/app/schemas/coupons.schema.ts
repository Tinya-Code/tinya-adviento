import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Issued coupons read-only collection (PLAN-FASES §7.4).
 *
 * No create/update/remove endpoints: coupons are issued exclusively by the
 * public open endpoint and redeemed via `/v/:code` or the backend API.
 */
export const couponsSchema: ResourceSchema = {
  id: 'coupons',
  label: 'Coupon',
  labelPlural: 'Coupons',
  kind: 'collection',
  uiViews: {
    list: { type: 'list' },
    detail: { type: 'detail', path: ':key' },
  },
  endpoint: {
    list: '/admin/campaigns/current/coupons',
    get: '/admin/campaigns/current/coupons/{key}',
  },
  customEndpoints: {
    redeem: {
      name: 'redeem',
      method: 'POST',
      path: '/admin/campaigns/current/coupons/{key}/redeem',
    },
  },
  keyField: 'code',
  titleField: 'code',
  search: ['code'],
  filters: [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'issued', label: 'Issued' },
        { value: 'redeemed', label: 'Redeemed' },
        { value: 'expired', label: 'Expired' },
      ],
    },
  ],
  listColumns: [
    { key: 'code', label: 'Code' },
    { key: 'day', label: 'Day', format: 'number' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'issuedAt', label: 'Issued', format: 'date' },
    { key: 'expiresAt', label: 'Expires', format: 'date' },
    { key: 'usedAt', label: 'Redeemed', format: 'date' },
  ],
  detail: {
    enabled: true,
    headerFields: ['code', 'status', 'issuedAt'],
  },
  actions: [
    {
      id: 'openValidation',
      type: 'navigate',
      label: 'Open QR View',
      urlTemplate: '/v/{code}',
      variant: 'outline',
    },
  ],
  fields: [
    { key: 'code', type: 'readonly-text', label: 'Code', readonly: true, copyable: true, width: 6 },
    { key: 'day', type: 'number', label: 'Day', readonly: true, width: 3 },
    { key: 'status', type: 'text', label: 'Status', readonly: true, width: 3 },
    { key: 'clientId', type: 'readonly-text', label: 'Client ID', readonly: true, width: 6 },
    { key: 'issuedAt', type: 'date', label: 'Issued At', readonly: true, width: 6 },
    { key: 'expiresAt', type: 'date', label: 'Expires At', readonly: true, width: 6 },
    { key: 'usedAt', type: 'date', label: 'Redeemed At', readonly: true, width: 6 },
  ],
};
