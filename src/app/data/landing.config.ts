import type { SnowConfig, ThemeColors } from '../domain/campaign.types';
import { TEMAS } from '../domain/campaign.constants';

/**
 * Local configuration of the campaign landing page (`/c/:slug`).
 *
 * The landing renders from this object and never reads the API campaign
 * config for its content (odd/tasks/interacciones-landing-mocks.md S2): the
 * campaign is loaded only when the visitor enters the calendar.
 */
export interface LandingConfig {
  negocio: { nombre: string; logo: string; direccion: string };
  pagina: { titulo: string; subtitulo: string };
  calendario: { fechaInicio: string; totalDias: number };
  contacto: { horario: string };
  nieve: SnowConfig;
  colores: ThemeColors;
  /** Layout tokens used by the garland and decoration layer. */
  diseno: { separacion: number; radio: number };
}

/** The landing's own config — independent from any campaign served by the API. */
export const LANDING_CONFIG: LandingConfig = {
  negocio: { nombre: 'Peluquería Estilo Norte', logo: '✂️', direccion: 'Av. Los Pinos 123' },
  pagina: { titulo: 'Calendario de Adviento', subtitulo: 'Cada día una sorpresa para ti' },
  calendario: { fechaInicio: '2026-12-01', totalDias: 24 },
  contacto: { horario: 'Lun a Sáb, 9 a. m. – 8 p. m.' },
  nieve: { activa: true, cantidad: 140, velocidad: 1, tamano: 2.5, viento: 0.3, color: '#ffffff' },
  colores: { ...TEMAS['clasico'] },
  diseno: { separacion: 12, radio: 14 },
};
