import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

/**
 * Calendar days collection (PLAN-FASES §7.2).
 *
 * Uses native `visibleWhen` conditions (Decisión B) to show type-specific
 * fields per `DayType` (`mensaje`, `cupon`, `enlace`, `video`). The `imagen`
 * type stays removed (S7): day 6 and day 10 are `enlace`. `video` came back
 * in S4 as an embedded player (`provider` + `videoUrl`). Includes
 * `applyDeadline` custom endpoint (L11).
 */
export const daysSchema: ResourceSchema = {
  id: 'days',
  label: 'Día',
  labelPlural: 'Días del calendario',
  kind: 'collection',
  access: {},
  scope: 'tenant',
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
    updateMethod: 'PATCH',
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
      label: 'Tipo',
      type: 'select',
      options: [
        { value: 'mensaje', label: 'Mensaje' },
        { value: 'cupon', label: 'Cupón' },
        { value: 'enlace', label: 'Enlace' },
        { value: 'video', label: 'Video' },
      ],
    },
  ],
  listColumns: [
    { key: 'day', label: 'Día', format: 'number' },
    { key: 'tipo', label: 'Tipo', format: 'badge' },
    { key: 'titulo', label: 'Título' },
    { key: 'vence', label: 'Vence', format: 'date' },
  ],
  actions: [
    {
      id: 'applyDeadline',
      type: 'apply-deadline' as 'trigger',
      label: 'Aplicar fecha límite a todos los cupones',
      variant: 'outline',
    },
  ],
  fields: [
    {
      key: 'day',
      type: 'number',
      label: 'Número de día',
      required: true,
      min: 1,
      max: 31,
      readonlyOn: 'update',
      width: 4,
    },
    {
      key: 'tipo',
      type: 'select',
      label: 'Tipo de contenido',
      required: true,
      default: 'cupon',
      width: 8,
      options: [
        { value: 'mensaje', label: 'Mensaje' },
        { value: 'cupon', label: 'Cupón' },
        { value: 'enlace', label: 'Enlace' },
        { value: 'video', label: 'Video' },
      ],
    },
    {
      key: 'titulo',
      type: 'text',
      label: 'Título',
      width: 8,
    },
    {
      key: 'icono',
      type: 'text',
      label: 'Emoji / Ícono',
      width: 4,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'mensaje' },
    },
    {
      key: 'texto',
      type: 'textarea',
      label: 'Descripción / Mensaje',
      width: 12,
      visibleWhen: { field: 'tipo', operator: 'ne', value: 'cupon' },
    },
    {
      key: 'url',
      type: 'url',
      label: 'Enlace del día',
      placeholder: 'https://...',
      width: 8,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'enlace' },
    },
    {
      key: 'boton',
      type: 'text',
      label: 'Etiqueta del botón',
      width: 4,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'enlace' },
    },
    {
      key: 'provider',
      type: 'select',
      label: 'Plataforma',
      required: true,
      default: 'youtube',
      width: 4,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'video' },
      options: [
        { value: 'youtube', label: 'YouTube' },
        { value: 'tiktok', label: 'TikTok' },
        { value: 'facebook', label: 'Facebook' },
      ],
    },
    {
      key: 'videoUrl',
      type: 'text',
      label: 'URL o ID del video',
      placeholder: 'https://... o el ID del video',
      required: true,
      width: 8,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'video' },
    },
    {
      key: 'discount',
      type: 'group',
      label: 'Descuento del cupón',
      display: 'card',
      width: 12,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'cupon' },
      fields: [
        {
          key: 'type',
          type: 'select',
          label: 'Tipo de descuento',
          required: true,
          default: 'percent',
          width: 4,
          options: [
            { value: 'percent', label: 'Porcentaje (%)' },
            { value: 'fixed', label: 'Monto fijo (S/)' },
            { value: 'nxm', label: 'Comprar N Pagar M (NxM)' },
            { value: 'free', label: 'Artículo gratis' },
          ],
        },
        {
          key: 'value',
          type: 'number',
          label: 'Valor (% o S/)',
          min: 0,
          width: 4,
          // percent | fixed: neither NxM nor free applies (array = AND).
          visibleWhen: [
            { field: 'type', operator: 'ne', value: 'nxm' },
            { field: 'type', operator: 'ne', value: 'free' },
          ],
        },
        {
          key: 'buy',
          type: 'number',
          label: 'Comprar (N)',
          min: 2,
          width: 2,
          visibleWhen: { field: 'type', operator: 'eq', value: 'nxm' },
        },
        {
          key: 'pay',
          type: 'number',
          label: 'Pagar (M)',
          min: 1,
          width: 2,
          visibleWhen: { field: 'type', operator: 'eq', value: 'nxm' },
        },
      ],
    },
    {
      key: 'condiciones',
      type: 'textarea',
      label: 'Términos y condiciones',
      width: 8,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'cupon' },
    },
    {
      key: 'vence',
      type: 'date',
      label: 'Fecha de vencimiento del cupón',
      width: 4,
      visibleWhen: { field: 'tipo', operator: 'eq', value: 'cupon' },
    },
  ],
};
