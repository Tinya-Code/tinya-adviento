import type { ResourceSchema } from '@tinya-code/gas-admin-ui';
import { ANIMACIONES, DISENOS, TEMAS } from '../domain/campaign.constants';

const HEX_COLOR_PATTERN = '^#[0-9a-fA-F]{6}$';

/**
 * Campaign configuration singleton (PLAN-FASES §7.1).
 *
 * Maps the 8 settings groups to `gas-admin-ui` sections while preserving the
 * `CampaignConfig` nested payload shape.
 * Security invariants:
 * - No `fechaSimulada` or `modo: 'simulada'` (L5) — only `unlockMode: 'fecha' | 'todo'` (L6).
 * - No `pin` or `secreto` in `canje` (L8) — secrets live exclusively on the API.
 */
export const campaignSchema: ResourceSchema = {
  id: 'campaign',
  label: 'Campaign',
  labelPlural: 'Campaign Settings',
  kind: 'singleton',
  uiViews: {
    settings: { type: 'form' },
  },
  endpoint: {
    get: '/admin/campaigns/current',
    update: '/admin/campaigns/current',
  },
  keyField: 'id',
  titleField: 'slug',
  listColumns: [],
  layout: {
    mode: 'sections',
    sections: [
      { id: 'intro', label: 'Welcome Intro' },
      { id: 'social', label: 'Social & Contact' },
      { id: 'calendar', label: 'Calendar' },
      { id: 'design', label: 'Board Design' },
      { id: 'theme', label: 'Theme & Colors' },
      { id: 'business', label: 'Business & Texts' },
      { id: 'snow', label: 'Snow Effect' },
      { id: 'redeem', label: 'Redemption' },
    ],
  },
  fields: [
    // 1. Intro
    {
      key: 'intro',
      type: 'group',
      label: 'Welcome Screen',
      display: 'inline',
      section: 'intro',
      width: 12,
      fields: [
        { key: 'activa', type: 'boolean', label: 'Enabled', width: 4 },
        {
          key: 'animacion',
          type: 'rich-select',
          label: 'Animation',
          cardWidth: 2,
          width: 12,
          options: ANIMACIONES.map((anim) => ({
            value: anim,
            label: anim.charAt(0).toUpperCase() + anim.slice(1),
            preview: `<span class="text-xs font-medium uppercase">${anim}</span>`,
          })),
        },
        { key: 'globo', type: 'text', label: 'Speech Bubble', width: 4 },
        {
          key: 'duracion',
          type: 'number',
          label: 'Duration (s)',
          min: 3,
          max: 12,
          validators: { min: 3, max: 12 },
          width: 4,
        },
        {
          key: 'frecuencia',
          type: 'select',
          label: 'Frequency',
          width: 4,
          options: [
            { value: 'siempre', label: 'Always' },
            { value: 'dia', label: 'Once per day' },
          ],
        },
        {
          key: 'mensajes',
          type: 'group',
          label: 'Greeting Messages',
          display: 'card',
          width: 12,
          fields: [
            { key: 'antes', type: 'textarea', label: 'Before start', width: 6 },
            { key: 'campana', type: 'textarea', label: 'During campaign', width: 6 },
            { key: 'navidad', type: 'textarea', label: 'Christmas', width: 6 },
            { key: 'anioNuevo', type: 'textarea', label: 'New Year', width: 6 },
            { key: 'cualquier', type: 'textarea', label: 'Any other day', width: 12 },
          ],
        },
      ],
    },

    // 2. Social & Contact
    {
      key: 'redes',
      type: 'group',
      label: 'Social Networks',
      display: 'card',
      section: 'social',
      width: 12,
      help: 'Leave empty to hide the network in the public footer.',
      fields: [
        { key: 'whatsapp', type: 'phone', label: 'WhatsApp', width: 4 },
        { key: 'instagram', type: 'url', label: 'Instagram', width: 4 },
        { key: 'facebook', type: 'url', label: 'Facebook', width: 4 },
        { key: 'tiktok', type: 'url', label: 'TikTok', width: 6 },
        { key: 'web', type: 'url', label: 'Website', width: 6 },
      ],
    },
    {
      key: 'contacto',
      type: 'group',
      label: 'Contact Info',
      display: 'card',
      section: 'social',
      width: 12,
      help: 'Leave empty to hide from the public footer.',
      fields: [
        { key: 'telefono', type: 'phone', label: 'Phone', width: 4 },
        { key: 'horario', type: 'text', label: 'Opening Hours', width: 4 },
        { key: 'mapa', type: 'url', label: 'Map URL', width: 4 },
      ],
    },

    // 3. Calendar
    {
      key: 'calendario',
      type: 'group',
      label: 'Calendar Schedule',
      display: 'inline',
      section: 'calendar',
      width: 12,
      fields: [
        {
          key: 'totalDias',
          type: 'number',
          label: 'Total Days',
          required: true,
          min: 1,
          max: 31,
          validators: { min: 1, max: 31 },
          width: 4,
        },
        { key: 'fechaInicio', type: 'date', label: 'Start Date', required: true, width: 4 },
        {
          key: 'unlockMode',
          type: 'select',
          label: 'Unlock Mode',
          required: true,
          width: 4,
          options: [
            { value: 'fecha', label: 'By real date (America/Lima)' },
            { value: 'todo', label: 'All unlocked' },
          ],
        },
      ],
    },

    // 4. Design
    {
      key: 'diseno',
      type: 'group',
      label: 'Board Layout',
      display: 'inline',
      section: 'design',
      width: 12,
      fields: [
        {
          key: 'tipo',
          type: 'select',
          label: 'Grid Strategy',
          required: true,
          width: 4,
          options: DISENOS.map((d) => ({
            value: d,
            label: d.charAt(0).toUpperCase() + d.slice(1),
          })),
        },
        { key: 'icono', type: 'text', label: 'Cell Icon', width: 4 },
        {
          key: 'columnas',
          type: 'number',
          label: 'Columns',
          min: 2,
          max: 8,
          validators: { min: 2, max: 8 },
          width: 4,
        },
        {
          key: 'tetrisColumnas',
          type: 'number',
          label: 'Tetris Columns',
          min: 4,
          max: 12,
          validators: { min: 4, max: 12 },
          width: 4,
          visibleWhen: { field: 'tipo', operator: 'eq', value: 'tetris' },
        },
        {
          key: 'separacion',
          type: 'number',
          label: 'Gap (px)',
          min: 0,
          max: 32,
          validators: { min: 0, max: 32 },
          width: 4,
        },
        {
          key: 'radio',
          type: 'number',
          label: 'Border Radius (px)',
          min: 0,
          max: 32,
          validators: { min: 0, max: 32 },
          width: 4,
        },
        { key: 'mezclar', type: 'boolean', label: 'Shuffle Cells', width: 4 },
        { key: 'semilla', type: 'number', label: 'Random Seed', min: 1, width: 4 },
        {
          key: 'mapa',
          type: 'string-list',
          label: 'Hand Map Rows',
          itemType: 'text',
          width: 12,
          help: 'One row string per line (e.g. ...AA...)',
          visibleWhen: { field: 'tipo', operator: 'eq', value: 'mapa' },
        },
      ],
    },

    // 5. Theme
    {
      key: 'colores',
      type: 'group',
      label: 'Theme Palette',
      display: 'inline',
      section: 'theme',
      width: 12,
      help: `Presets available in domain: ${Object.keys(TEMAS).join(', ')}`,
      fields: [
        { key: 'fondo1', type: 'color', label: 'Background 1', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'fondo2', type: 'color', label: 'Background 2', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'primario', type: 'color', label: 'Primary', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'secundario', type: 'color', label: 'Secondary', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'acento', type: 'color', label: 'Accent', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'papel', type: 'color', label: 'Paper', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'texto', type: 'color', label: 'Text', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
      ],
    },

    // 6. Business & Texts
    {
      key: 'negocio',
      type: 'group',
      label: 'Business Identity',
      display: 'card',
      section: 'business',
      width: 12,
      fields: [
        { key: 'nombre', type: 'text', label: 'Business Name', required: true, width: 6 },
        { key: 'logo', type: 'text', label: 'Logo (emoji or URL)', width: 6 },
        { key: 'direccion', type: 'text', label: 'Address', width: 6 },
        {
          key: 'prefijo',
          type: 'text',
          label: 'Coupon Prefix',
          required: true,
          validators: { pattern: '^[A-Z0-9]{2,6}$', minLength: 2, maxLength: 6 },
          help: '2–6 uppercase alphanumeric characters (e.g. EN)',
          width: 6,
        },
      ],
    },
    {
      key: 'pagina',
      type: 'group',
      label: 'Public Copy',
      display: 'card',
      section: 'business',
      width: 12,
      fields: [
        { key: 'titulo', type: 'text', label: 'Page Title', required: true, width: 6 },
        { key: 'subtitulo', type: 'text', label: 'Subtitle', width: 6 },
        { key: 'pie', type: 'textarea', label: 'Footer Legal Note', width: 12 },
      ],
    },

    // 7. Snow
    {
      key: 'nieve',
      type: 'group',
      label: 'Snow Particles',
      display: 'inline',
      section: 'snow',
      width: 12,
      fields: [
        { key: 'activa', type: 'boolean', label: 'Enabled', width: 4 },
        {
          key: 'cantidad',
          type: 'number',
          label: 'Particle Count',
          min: 0,
          max: 500,
          validators: { min: 0, max: 500 },
          width: 4,
        },
        { key: 'velocidad', type: 'number', label: 'Speed', min: 0.1, max: 5, width: 4 },
        { key: 'tamano', type: 'number', label: 'Size', min: 1, max: 10, width: 4 },
        { key: 'viento', type: 'number', label: 'Wind', min: -3, max: 3, width: 4 },
        { key: 'color', type: 'color', label: 'Snow Color', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
      ],
    },

    // 8. Redemption (L8: NO pin, NO secreto)
    {
      key: 'canje',
      type: 'group',
      label: 'Coupon Redemption',
      display: 'inline',
      section: 'redeem',
      width: 12,
      fields: [
        {
          key: 'metodo',
          type: 'select',
          label: 'Redemption Method',
          required: true,
          width: 6,
          options: [
            { value: 'ambos', label: 'QR + Code' },
            { value: 'pin', label: 'PIN only' },
            { value: 'caja', label: 'Cashier only' },
          ],
        },
        {
          key: 'vence',
          type: 'date',
          label: 'Default Expiration Date',
          width: 6,
          help: 'Fallback expiration when a coupon day does not specify one.',
        },
      ],
    },
  ],
};
