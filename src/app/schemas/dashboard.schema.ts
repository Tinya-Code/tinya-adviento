import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Admin overview dashboard (PLAN-FASES §7.4).
 * Read-only KPIs for campaign opens and coupon redemptions.
 */
export const dashboardSchema: ResourceSchema = {
  id: 'dashboard',
  label: 'Dashboard',
  labelPlural: 'Dashboard',
  kind: 'dashboard',
  uiViews: {
    overview: { type: 'dashboard' },
  },
  endpoint: {
    get: '/admin/dashboard',
  },
  keyField: 'id',
  titleField: 'label',
  listColumns: [],
  fields: [],
  widgets: [
    {
      type: 'metric-card',
      key: 'totalOpens',
      label: 'Day Opens',
      hint: 'Total calendar days opened',
      width: 3,
      mobileWidth: 6,
    },
    {
      type: 'metric-card',
      key: 'totalRedemptions',
      label: 'Total Redemptions',
      hint: 'Coupons redeemed all time',
      width: 3,
      mobileWidth: 6,
    },
    {
      type: 'metric-card',
      key: 'redeemedToday',
      label: 'Redeemed Today',
      hint: 'Coupons validated today',
      width: 3,
      mobileWidth: 6,
    },
    {
      type: 'metric-card',
      key: 'redemptionRate',
      label: 'Redemption Rate',
      hint: 'Redeemed / issued (%)',
      width: 3,
      mobileWidth: 6,
    },
    {
      type: 'qr-scan',
      key: 'scanRedeem',
      label: 'Escanear y Canjear Cupón',
      help: 'Apunta la cámara al QR del cliente para validar y canjear el cupón',
      width: 3,
      mobileWidth: 6,
      request: {
        method: 'POST',
        endpoint: '/admin/campaigns/current/coupons/{code}/redeem',
        body: {},
      },
    },
  ],
};
