import type { ResourceSchema } from '@tinya-code/gas-admin-ui';
import { ANIMACIONES, DISENOS, PRESENTACIONES, TEMAS } from '../domain/campaign.constants';

/**
 * Campaign configuration singleton (PLAN-FASES §7.1).
 *
 * Shrunk to the editable sections (S1–S10): `diseno.tipo` (design),
 * `tema` (theme/colors), `intro.animacion` (loading screen) and `negocio`
 * (name + logo). The `calendario` (except `preset`), `pagina`, `colores`,
 * `redes`, `contacto` and `canje` groups are fixed product
 * defaults written by the API template and are no longer declared in the
 * admin form.
 * Security invariants:
 * - No `fechaSimulada` or `modo: 'simulada'` (L5) — only `unlockMode: 'fecha' | 'todo'` (L6).
 * - No `pin` or `secreto` in `canje` (L8) — secrets live exclusively on the API.
 */
export const campaignSchema: ResourceSchema = {
  id: 'campaign',
  label: 'Campaña',
  labelPlural: 'Ajustes de Campaña',
  kind: 'singleton',
  access: {},
  scope: 'tenant',
  uiViews: {
    settings: { type: 'form' },
  },
  endpoint: {
    get: '/admin/campaigns/current',
    update: '/admin/campaigns/current',
    updateMethod: 'PATCH',
    responseUnwrap: { dataKey: 'config' },
  },
  keyField: 'id',
  titleField: 'slug',
  listColumns: [],
  layout: {
    mode: 'sections',
    sections: [
      { id: 'intro', label: 'Pantalla de carga' },
      { id: 'design', label: 'Diseño del tablero' },
      { id: 'theme', label: 'Tema y colores' },
      { id: 'business', label: 'Negocio' },
    ],
  },
  fields: [
    // 0. Intro — the loading-screen animation selector (restored: the
    //    public overlay still consumes `intro.animacion`, falling back
    //    to 'galleta' when it is missing or unknown).
    {
      key: 'intro',
      type: 'group',
      label: 'Animación de pantalla de carga',
      display: 'inline',
      section: 'intro',
      width: 12,
      fields: [
        {
          key: 'animacion',
          type: 'rich-select',
          label: 'Animación',
          default: 'galleta',
          cardWidth: 2,
          width: 12,
          options: ANIMACIONES.map((anim) => ({
            value: anim,
            label: anim.charAt(0).toUpperCase() + anim.slice(1),
            preview: `<span class="text-xs font-medium uppercase">${anim}</span>`,
          })),
        },
      ],
    },

    // 1. Design — only `tipo` is editable; the rest of `diseno` is fixed (S2)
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
          default: 'arbol',
          width: 4,
          options: DISENOS.map((d) => ({
            value: d,
            label: d.charAt(0).toUpperCase() + d.slice(1),
          })),
        },
      ],
    },

    // 2. Theme — a single flat palette choice (S8, S13)
    {
      key: 'tema',
      type: 'rich-select',
      label: 'Paleta de tema',
      section: 'theme',
      cardWidth: 3,
      width: 12,
      default: 'clasico',
      options: Object.entries(TEMAS).map(([value, colors]) => ({
        value,
        label: value.charAt(0).toUpperCase() + value.slice(1),
        preview: `<span class="flex gap-1">${Object.values(colors).map((c) => `<span class="size-4 rounded-full" style="background:${c}"></span>`).join('')}</span>`,
      })),
    },

    // 3. Business — only `nombre` and `logo` are editable (S10), plus `status`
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
      ],
    },
    {
      key: 'calendario',
      type: 'group',
      label: 'Duración de la campaña',
      display: 'inline',
      section: 'business',
      width: 12,
      fields: [
        {
          key: 'preset',
          type: 'select',
          label: 'Paquete de días',
          required: true,
          default: '12-navidad',
          width: 6,
          options: Object.entries(PRESENTACIONES).map(([value, spec]) => ({
            value,
            label: spec.nombre,
          })),
        },
      ],
    },
    {
      key: 'status',
      type: 'select',
      label: 'Estado de la campaña',
      required: true,
      default: 'draft',
      section: 'business',
      width: 6,
      options: [
        { value: 'draft', label: 'Borrador (oculta al público)' },
        { value: 'live', label: 'Activa (visible al público)' },
        { value: 'paused', label: 'Pausada' },
      ],
    },
    {
      key: 'slug',
      type: 'campaign-share' as 'readonly-text',
      label: 'Enlace y QR del negocio',
      readonly: true,
      section: 'business',
      width: 12,
    },
  ],
};
