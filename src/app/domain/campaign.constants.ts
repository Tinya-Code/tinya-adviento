import type {
  DayType,
  DesignConfig,
  DesignKind,
  IntroAnimation,
  IntroConfig,
  SnowConfig,
  ThemeColors,
} from './campaign.types';

/** Ready-made color themes (admin presets). */
export const TEMAS: Record<string, ThemeColors> = {
  clasico: { fondo1: '#14392a', fondo2: '#06140f', primario: '#b3202a', secundario: '#1f6b45', acento: '#f2c14e', papel: '#fff8ec', texto: '#fdf6e9' },
  polar: { fondo1: '#1d4e7a', fondo2: '#08182b', primario: '#2e6fb0', secundario: '#4aa3b8', acento: '#bfe9ff', papel: '#f4faff', texto: '#eef8ff' },
  dorado: { fondo1: '#2a2118', fondo2: '#0b0805', primario: '#8c1c2b', secundario: '#8a6a24', acento: '#e8c36a', papel: '#fdf5e2', texto: '#f8edd4' },
  dulce: { fondo1: '#a3243b', fondo2: '#4a0d1b', primario: '#d6334c', secundario: '#2f8f6b', acento: '#ffe3a3', papel: '#fffaf3', texto: '#fff4f2' },
};

/** Duration presets (admin). */
export const PRESENTACIONES: Record<string, { nombre: string; totalDias: number; fechaInicio: string }> = {
  '7-navidad': { nombre: '7 días hasta Navidad (18 dic – 24 dic)', totalDias: 7, fechaInicio: '2026-12-18' },
  '12-navidad': { nombre: '12 días hasta Navidad (13 dic – 24 dic)', totalDias: 12, fechaInicio: '2026-12-13' },
  '14-reyes': { nombre: 'Navidad a Bajada de Reyes — 14 días (24 dic – 6 ene)', totalDias: 14, fechaInicio: '2026-12-24' },
  '20-reyes': { nombre: '7 días antes de Navidad a Reyes — 20 días (18 dic – 6 ene)', totalDias: 20, fechaInicio: '2026-12-18' },
};

/** Fields and icon per day content type. */
export const TIPOS: Record<DayType, { icono: string; campos: string[] }> = {
  mensaje: { icono: '💌', campos: ['titulo', 'icono', 'texto'] },
  cupon: { icono: '🎟️', campos: ['titulo', 'beneficio', 'condiciones', 'vence'] },
  enlace: { icono: '🔗', campos: ['titulo', 'texto', 'url', 'boton'] },
  video: { icono: '🎬', campos: ['titulo', 'texto', 'provider', 'videoUrl'] },
};

/** Available grid strategies. */
export const DISENOS: DesignKind[] = [
  'clasico',
  'mosaico',
  'arbol',
  'rompecabezas',
  'tetris',
  'mapa',
];

/** Available intro animations. */
export const ANIMACIONES: IntroAnimation[] = ['santa', 'galleta', 'avion', 'regalo', 'arbol'];

/** Cell background palette, indexed by position in the grid. */
export const CELL_COLORS: readonly string[] = [
  'var(--primario)',
  'var(--secundario)',
  'color-mix(in srgb,var(--primario) 60%,#000)',
  'color-mix(in srgb,var(--secundario) 65%,var(--acento))',
];

/**
 * Snow used when the campaign config carries no `nieve` block (or has not
 * loaded yet), so the snow never silently disappears. An explicit
 * `nieve.activa: false` still wins: this only fills in a missing value.
 */
export const SNOW_DEFAULT: SnowConfig = {
  activa: true,
  cantidad: 140,
  velocidad: 1,
  tamano: 2.5,
  viento: 0.3,
  color: '#ffffff',
};

/**
 * Frontend-owned design values (adviento-config-cleanup S3): the API only
 * serves `diseno.tipo` now, so every other token of the board comes from
 * here. `CampaignStore.load` merges these under whatever the API returns.
 */
export const DESIGN_DEFAULT: DesignConfig = {
  tipo: 'arbol',
  icono: '🎁',
  columnas: 6,
  separacion: 12,
  radio: 14,
  mezclar: false,
  semilla: 7,
  mosaico: ['2x2', '1x1', '1x1', '1x2', '2x1', '1x1', '1x1', '1x1'],
  tetrisColumnas: 8,
  mapa: [
    '...AA...',
    '..BAAC..',
    '..BBCC..',
    '.DDEEFF.',
    '.DGEEHF.',
    'IGGJJHHK',
    'IIIJJKKK',
    '...LL...',
  ],
};

/**
 * Frontend-owned loading-screen values (adviento-config-cleanup S2): the
 * API only serves `intro.animacion`; copy, timing and frequency live here
 * and are merged under the API value by `CampaignStore.load`.
 */
export const INTRO_DEFAULT: IntroConfig = {
  activa: true,
  animacion: 'santa',
  globo: '¡Jo, jo, jo!',
  duracion: 6,
  frecuencia: 'siempre',
  mensajes: {
    antes: '{negocio} está preparando tus sorpresas. ¡Empezamos el {inicio}!',
    campana: '{negocio} tiene una sorpresa para ti hoy. Faltan {faltan} para Navidad.',
    navidad: '¡Feliz Navidad! De parte de toda la familia de {negocio}.',
    anioNuevo: '{negocio} te desea un próspero Año Nuevo. ¡Gracias por acompañarnos!',
    cualquier: 'En {negocio} siempre es un buen día para consentirte. ¡Qué alegría verte!',
  },
};
