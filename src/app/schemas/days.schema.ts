import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Calendar days collection (PLAN-FASES §7.2).
 *
 * Uses native `visibleWhen` conditions (Decisión B) to show type-specific
 * fields per `DayType` (`mensaje`, `cupon`, `video`, `imagen`, `enlace`).
 * Includes `applyDeadline` custom endpoint (L11).
 */
export const daysSchema: ResourceSchema = {
  id: 'days',
  label: 'Day',
  labelPlural: 'Calendar Days',
  kind: 'collection',
  uiViews: {
    list: { type: 'list' },
    create: { type: 'form', path: 'new' },
    edit: { type: 'form', path: ':key/edit' },
  },
  endpoint: {
    list: '/admin/campaigns/current/days',
    get: '/admin/campaigns/current/days/{key}',
    create: '/admin/campaigns/current/days',
    update: '/admin/campaigns/current/days/{key}',
    remove: '/admin/campaigns/current/days/{key}',
  },
  customEndpoints: {
    applyDeadline: {
      name: 'applyDeadline',
      method: 'POST',
      path: '/admin/campaigns/current/apply-deadline',
      payloadMode: 'json',
    },
  },
  keyField: 'day',
  titleField: 'titulo',
  search: ['titulo'],
  filters: [
    {
      key: 'tipo',
      label: 'Type',
      type: 'select',
      options: [
        { value: 'mensaje', label: 'Message' },
        { value: 'cupon', label: 'Coupon' },
        { value: 'video', label: 'Video' },
        { value: 'imagen', label: 'Image' },
        { value: 'enlace', label: 'Link' },
      ],
    },
  ],
  listColumns: [
    { key: 'day', label: 'Day', format: 'number' },
    { key: 'tipo', label: 'Type', format: 'badge' },
    { key: 'titulo', label: 'Title' },
    { key: 'vence', label: 'Expires', format: 'date' },
  ],
  actions: [
    {
      id: 'applyDeadline',
      type: 'apply-deadline' as 'trigger',
      label: 'Apply deadline to all coupons',
      variant: 'outline',
    },
  ],
  fields: [
    {
      key: 'day',
      type: 'number',
      label: 'Day Number',
      required: true,
      min: 1,
      max: 31,
      validators: { min: 1, max: 31 },
      readonlyOn: 'update',
      width: 4,
    },
    {
      key: 'tipo',
      type: 'select',
      label: 'Content Type',
      required: true,
      width: 8,
      options: [
        { value: 'mensaje', label: 'Message' },
        { value: 'cupon', label: 'Coupon' },
        { value: 'video', label: 'Video' },
        { value: 'imagen', label: 'Image' },
        { value: 'enlace', label: 'Link' },
      ],
    },
    {
      key: 'titulo',
      type: 'text',
      label: 'Title',
      width: 8,
      visibleWhen: { field: 'tipo', operator: 'ne', value: 'imagen' },
    },
    {
      key: 'icono',
      type: 'text',
      label: 'Emoji / Icon',
      width: 4,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'mensaje' },
    },
    {
      key: 'texto',
      type: 'textarea',
      label: 'Description / Message',
      width: 12,
      visibleWhen: { field: 'tipo', operator: 'ne', value: 'cupon' },
    },
    {
      key: 'url',
      type: 'url',
      label: 'Media or Target URL',
      placeholder: 'https://...',
      width: 8,
      visibleWhen: { field: 'tipo', operator: 'ne', value: 'cupon' },
    },
    {
      key: 'boton',
      type: 'text',
      label: 'Button Label',
      width: 4,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'enlace' },
    },
    {
      key: 'discount',
      type: 'group',
      label: 'Coupon Discount',
      display: 'card',
      width: 12,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'cupon' },
      fields: [
        {
          key: 'type',
          type: 'select',
          label: 'Discount Type',
          required: true,
          width: 4,
          options: [
            { value: 'percent', label: 'Percentage (%)' },
            { value: 'fixed', label: 'Fixed Amount (S/)' },
            { value: 'nxm', label: 'Buy N Pay M (NxM)' },
            { value: 'free', label: 'Free Item' },
          ],
        },
        {
          key: 'value',
          type: 'number',
          label: 'Value (% or S/)',
          min: 0,
          width: 4,
        },
        {
          key: 'buy',
          type: 'number',
          label: 'Buy (N)',
          min: 2,
          width: 2,
        },
        {
          key: 'pay',
          type: 'number',
          label: 'Pay (M)',
          min: 1,
          width: 2,
        },
      ],
    },
    {
      key: 'condiciones',
      type: 'textarea',
      label: 'Terms & Conditions',
      width: 8,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'cupon' },
    },
    {
      key: 'vence',
      type: 'date',
      label: 'Coupon Expiration Date',
      width: 4,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'cupon' },
    },
  ],
};
