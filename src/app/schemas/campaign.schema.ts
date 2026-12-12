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
  label: 'Campaña',
  labelPlural: 'Ajustes de Campaña',
  kind: 'singleton',
  uiViews: {
    settings: { type: 'form' },
  },
  endpoint: {
    get: '/admin/campaigns/current',
    update: '/admin/campaigns/current',
    responseUnwrap: { dataKey: 'config' },
  },
  keyField: 'id',
  titleField: 'slug',
  listColumns: [],
  layout: {
    mode: 'sections',
    sections: [
      { id: 'intro', label: 'Intro de bienvenida' },
      { id: 'social', label: 'Redes sociales y contacto' },
      { id: 'calendar', label: 'Calendario' },
      { id: 'design', label: 'Diseño del tablero' },
      { id: 'theme', label: 'Tema y colores' },
      { id: 'business', label: 'Negocio y Textos' },
      { id: 'snow', label: 'Efecto de nieve' },
      { id: 'redeem', label: 'Redención' },
    ],
  },
  fields: [
    // 1. Intro
    {
      key: 'intro',
      type: 'group',
      label: 'Pantalla de bienvenida',
      display: 'inline',
      section: 'intro',
      width: 12,
      fields: [
        { key: 'activa', type: 'boolean', label: 'Activo', width: 4 },
        {
          key: 'animacion',
          type: 'rich-select',
          label: 'Animación',
          cardWidth: 2,
          width: 12,
          options: ANIMACIONES.map((anim) => ({
            value: anim,
            label: anim.charAt(0).toUpperCase() + anim.slice(1),
            preview: `<span class="text-xs font-medium uppercase">${anim}</span>`,
          })),
        },
        { key: 'globo', type: 'text', label: 'Burbuja de diálogo', width: 4 },
        {
          key: 'duracion',
          type: 'number',
          label: 'Duración (s)',
          min: 3,
          max: 12,
          width: 4,
        },
        {
          key: 'frecuencia',
          type: 'select',
          label: 'Frecuencia',
          width: 4,
          options: [
            { value: 'siempre', label: 'Siempre' },
            { value: 'dia', label: 'Una vez al día' },
          ],
        },
        {
          key: 'mensajes',
          type: 'group',
          label: 'Mensajes de bienvenida',
          display: 'card',
          width: 12,
          fields: [
            { key: 'antes', type: 'textarea', label: 'Antes del inicio', width: 6 },
            { key: 'campana', type: 'textarea', label: 'Durante la campaña', width: 6 },
            { key: 'navidad', type: 'textarea', label: 'Navidad', width: 6 },
            { key: 'anioNuevo', type: 'textarea', label: 'Año Nuevo', width: 6 },
            { key: 'cualquier', type: 'textarea', label: 'Cualquier otro día', width: 12 },
          ],
        },
      ],
    },

    // 2. Social & Contact
    {
      key: 'redes',
      type: 'group',
      label: 'Redes sociales',
      display: 'card',
      section: 'social',
      width: 12,
      help: 'Leave empty to hide the network in the public footer.',
      fields: [
        { key: 'whatsapp', type: 'phone', label: 'WhatsApp', width: 4 },
        { key: 'instagram', type: 'url', label: 'Instagram', width: 4 },
        { key: 'facebook', type: 'url', label: 'Facebook', width: 4 },
        { key: 'tiktok', type: 'url', label: 'TikTok', width: 6 },
        { key: 'web', type: 'url', label: 'Sitio web', width: 6 },
      ],
    },
    {
      key: 'contacto',
      type: 'group',
      label: 'Información de contacto',
      display: 'card',
      section: 'social',
      width: 12,
      help: 'Leave empty to hide from the public footer.',
      fields: [
        { key: 'telefono', type: 'phone', label: 'Teléfono', width: 4 },
        { key: 'horario', type: 'text', label: 'Horario de apertura', width: 4 },
        { key: 'mapa', type: 'url', label: 'URL del mapa', width: 4 },
      ],
    },

    // 3. Calendar
    {
      key: 'calendario',
      type: 'group',
      label: 'Horario del calendario',
      display: 'inline',
      section: 'calendar',
      width: 12,
      fields: [
        {
          key: 'totalDias',
          type: 'number',
          label: 'Total de días',
          required: true,
          min: 1,
          max: 31,
          width: 4,
        },
        { key: 'fechaInicio', type: 'date', label: 'Fecha de inicio', required: true, width: 4 },
        {
          key: 'unlockMode',
          type: 'select',
          label: 'Modo de desbloqueo',
          required: true,
          width: 4,
          options: [
            { value: 'fecha', label: 'Por fecha real (America/Lima)' },
            { value: 'todo', label: 'Todo desbloqueado' },
          ],
        },
      ],
    },

    // 4. Design
    {
      key: 'diseno',
      type: 'group',
      label: 'Diseño del tablero',
      display: 'inline',
      section: 'design',
      width: 12,
      fields: [
        {
          key: 'tipo',
          type: 'select',
          label: 'Estrategia de cuadrícula',
          required: true,
          width: 4,
          options: DISENOS.map((d) => ({
            value: d,
            label: d.charAt(0).toUpperCase() + d.slice(1),
          })),
        },
        { key: 'icono', type: 'text', label: 'Ícono de celda', width: 4 },
        {
          key: 'columnas',
          type: 'number',
          label: 'Columnas',
          min: 2,
          max: 8,
          width: 4,
        },
        {
          key: 'tetrisColumnas',
          type: 'number',
          label: 'Columnas Tetris',
          min: 4,
          max: 12,
          width: 4,
          visibleWhen: { field: 'tipo', operator: 'eq', value: 'tetris' },
        },
        {
          key: 'separacion',
          type: 'number',
          label: 'Separación (px)',
          min: 0,
          max: 32,
          width: 4,
        },
        {
          key: 'radio',
          type: 'number',
          label: 'Radio de borde (px)',
          min: 0,
          max: 32,
          width: 4,
        },
        { key: 'mezclar', type: 'boolean', label: 'Barajar celdas', width: 4 },
        { key: 'semilla', type: 'number', label: 'Semilla aleatoria', min: 1, width: 4 },
        {
          key: 'mapa',
          type: 'string-list',
          label: 'Filas del mapa manual',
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
      label: 'Paleta de tema',
      display: 'inline',
      section: 'theme',
      width: 12,
      help: `Presets available in domain: ${Object.keys(TEMAS).join(', ')}`,
      fields: [
        { key: 'fondo1', type: 'color', label: 'Fondo 1', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'fondo2', type: 'color', label: 'Fondo 2', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'primario', type: 'color', label: 'Primario', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'secundario', type: 'color', label: 'Secundario', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'acento', type: 'color', label: 'Acento', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'papel', type: 'color', label: 'Papel', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
        { key: 'texto', type: 'color', label: 'Texto', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
      ],
    },

    // 6. Business & Texts
    {
      key: 'negocio',
      type: 'group',
      label: 'Identidad del negocio',
      display: 'card',
      section: 'business',
      width: 12,
      fields: [
        { key: 'nombre', type: 'text', label: 'Nombre del negocio', required: true, width: 6 },
        { key: 'logo', type: 'text', label: 'Logo (emoji o URL)', width: 6 },
        { key: 'direccion', type: 'text', label: 'Dirección', width: 6 },
        {
          key: 'prefijo',
          type: 'text',
          label: 'Prefijo del cupón',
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
      label: 'Copia pública',
      display: 'card',
      section: 'business',
      width: 12,
      fields: [
        { key: 'titulo', type: 'text', label: 'Título de la página', required: true, width: 6 },
        { key: 'subtitulo', type: 'text', label: 'Subtítulo', width: 6 },
        { key: 'pie', type: 'textarea', label: 'Nota legal del pie', width: 12 },
      ],
    },

    // 7. Snow
    {
      key: 'nieve',
      type: 'group',
      label: 'Partículas de nieve',
      display: 'inline',
      section: 'snow',
      width: 12,
      fields: [
        { key: 'activa', type: 'boolean', label: 'Activo', width: 4 },
        {
          key: 'cantidad',
          type: 'number',
          label: 'Cantidad de partículas',
          min: 0,
          max: 500,
          width: 4,
        },
        { key: 'velocidad', type: 'number', label: 'Velocidad', min: 0.1, max: 5, width: 4 },
        { key: 'tamano', type: 'number', label: 'Tamaño', min: 1, max: 10, width: 4 },
        { key: 'viento', type: 'number', label: 'Viento', min: -3, max: 3, width: 4 },
        { key: 'color', type: 'color', label: 'Color de nieve', validators: { pattern: HEX_COLOR_PATTERN }, width: 4 },
      ],
    },

    // 8. Redemption (L8: NO pin, NO secreto)
    {
      key: 'canje',
      type: 'group',
      label: 'Redención de cupón',
      display: 'inline',
      section: 'redeem',
      width: 12,
      fields: [
        {
          key: 'metodo',
          type: 'select',
          label: 'Método de redención',
          required: true,
          width: 6,
          options: [
            { value: 'ambos', label: 'QR + Código' },
            { value: 'pin', label: 'Solo PIN' },
            { value: 'caja', label: 'Solo cajero' },
          ],
        },
        {
          key: 'vence',
          type: 'date',
          label: 'Fecha de vencimiento por defecto',
          width: 6,
          help: 'Fallback expiration when a coupon day does not specify one.',
        },
      ],
    },
  ],
};
