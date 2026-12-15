import type { DayType, DesignKind, IntroAnimation, SnowConfig, ThemeColors } from './campaign.types';

/** Ready-made color themes (admin presets). */
export const TEMAS: Record<string, ThemeColors> = {
  clasico: { fondo1: '#14392a', fondo2: '#06140f', primario: '#b3202a', secundario: '#1f6b45', acento: '#f2c14e', papel: '#fff8ec', texto: '#fdf6e9' },
  polar: { fondo1: '#1d4e7a', fondo2: '#08182b', primario: '#2e6fb0', secundario: '#4aa3b8', acento: '#bfe9ff', papel: '#f4faff', texto: '#eef8ff' },
  dorado: { fondo1: '#2a2118', fondo2: '#0b0805', primario: '#8c1c2b', secundario: '#8a6a24', acento: '#e8c36a', papel: '#fdf5e2', texto: '#f8edd4' },
  dulce: { fondo1: '#a3243b', fondo2: '#4a0d1b', primario: '#d6334c', secundario: '#2f8f6b', acento: '#ffe3a3', papel: '#fffaf3', texto: '#fff4f2' },
};

/** Duration presets (admin). */
export const PRESENTACIONES: Record<string, { nombre: string; totalDias: number; fechaInicio: string }> = {
  '24': { nombre: 'Adviento (24 días)', totalDias: 24, fechaInicio: '2026-12-01' },
  '25': { nombre: 'Hasta Navidad (25 días)', totalDias: 25, fechaInicio: '2026-12-01' },
  '31': { nombre: 'Todo diciembre (31 días)', totalDias: 31, fechaInicio: '2026-12-01' },
  '12': { nombre: '12 días de Navidad (13–24)', totalDias: 12, fechaInicio: '2026-12-13' },
  '7': { nombre: 'Semana navideña (18–24)', totalDias: 7, fechaInicio: '2026-12-18' },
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
