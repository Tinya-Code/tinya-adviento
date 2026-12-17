import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Admin overview dashboard (PLAN-FASES §7.4).
 * QR-scan wallet only: the owner removed the KPI widgets (S6) — the admin
 * scans and redeems coupons, nothing else.
 */
export const dashboardSchema: ResourceSchema = {
  id: 'dashboard',
  label: 'Panel',
  labelPlural: 'Panel',
  kind: 'dashboard',
  scope: 'tenant',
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
      type: 'qr-scan',
      key: 'scanRedeem',
      label: 'Escanear y Canjear Cupón',
      help: 'Apunta la cámara al QR del cliente para validar y canjear el cupón',
      width: 8,
      mobileWidth: 12,
      request: {
        method: 'POST',
        endpoint: '/admin/campaigns/current/coupons/{code}/redeem',
      },
    },
    {
      type: 'qr-code',
      key: 'campaignSlug',
      label: 'QR de la Campaña',
      help: 'Comparte o descarga el QR público para que tus clientes entren al calendario',
      width: 4,
      mobileWidth: 12,
      size: 200,
    },
  ],
};
