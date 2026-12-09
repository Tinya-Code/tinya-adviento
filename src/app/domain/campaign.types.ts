/**
 * Campaign domain model.
 *
 * This is the cleaned port of `doc/calendario-adviento-v2.html`: prototype
 * tooling is deliberately absent (see doc/PLAN-FASES-ANGULAR.md §2):
 * - no `fechaSimulada` / `modo: 'simulada'` → only `unlockMode: 'fecha' | 'todo'`
 * - no `canje.pin` / `canje.secreto` → redemption secrets live in the API
 */

export type UnlockMode = 'fecha' | 'todo';

export type DayType = 'mensaje' | 'cupon' | 'video' | 'imagen' | 'enlace';

export type CampaignStatus = 'draft' | 'live' | 'paused';

/** Visual state of a calendar cell. */
export type CellState = 'abierta' | 'libre' | 'bloqueada';

export type GreetingMoment = 'navidad' | 'anioNuevo' | 'campana' | 'antes' | 'cualquier';

export type DesignKind =
  | 'clasico'
  | 'mosaico'
  | 'arbol'
  | 'rompecabezas'
  | 'tetris'
  | 'mapa';

export type IntroAnimation = 'santa' | 'galleta' | 'avion' | 'regalo' | 'arbol';

export type IntroFrequency = 'siempre' | 'dia';

export type RedeemMethod = 'ambos' | 'pin' | 'caja';

export interface ThemeColors {
  fondo1: string;
  fondo2: string;
  primario: string;
  secundario: string;
  acento: string;
  papel: string;
  texto: string;
}

export interface BusinessConfig {
  nombre: string;
  logo: string;
  direccion: string;
  prefijo: string;
}

export interface PageConfig {
  titulo: string;
  subtitulo: string;
  pie: string;
}

export interface CalendarConfig {
  /** Days shown in the calendar (1–31). */
  totalDias: number;
  /** ISO date of day 1 (`YYYY-MM-DD`). */
  fechaInicio: string;
  /** `fecha`: unlock by real date · `todo`: every day open. */
  unlockMode: UnlockMode;
}

export interface DesignConfig {
  tipo: DesignKind;
  icono: string;
  columnas: number;
  separacion: number;
  radio: number;
  mezclar: boolean;
  semilla: number;
  mosaico: string[];
  tetrisColumnas: number;
  mapa: string[];
}

export interface IntroMessages {
  antes: string;
  campana: string;
  navidad: string;
  anioNuevo: string;
  cualquier: string;
}

export interface IntroConfig {
  activa: boolean;
  animacion: IntroAnimation;
  globo: string;
  duracion: number;
  frecuencia: IntroFrequency;
  mensajes: IntroMessages;
}

export interface SocialConfig {
  whatsapp: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  web: string;
}

export interface ContactConfig {
  telefono: string;
  horario: string;
  mapa: string;
}

export interface SnowConfig {
  activa: boolean;
  cantidad: number;
  velocidad: number;
  tamano: number;
  viento: number;
  color: string;
}

export interface RedeemConfig {
  metodo: RedeemMethod;
  /** General expiry (`YYYY-MM-DD`). Per-day expiry lives on the coupon content. */
  vence: string;
}

/**
 * Structured discount (PLANIFICACION-CUPONES §3). The display label is
 * derived with `benefitLabel()` so the text can never contradict the math.
 */
export type Discount =
  | { type: 'percent'; value: number }
  | { type: 'fixed'; value: number }
  | { type: 'nxm'; buy: number; pay: number }
  | { type: 'free' };

export interface DayContent {
  tipo: DayType;
  titulo?: string;
  icono?: string;
  texto?: string;
  /** Legacy free-text label; prefer `discount` when present. */
  beneficio?: string;
  /** Structured discount for `tipo: 'cupon'` days (Fase 3+). */
  discount?: Discount;
  condiciones?: string;
  vence?: string;
  url?: string;
  boton?: string;
}

export interface CampaignConfig {
  negocio: BusinessConfig;
  pagina: PageConfig;
  colores: ThemeColors;
  calendario: CalendarConfig;
  diseno: DesignConfig;
  intro: IntroConfig;
  redes: SocialConfig;
  contacto: ContactConfig;
  nieve: SnowConfig;
  canje: RedeemConfig;
  dias: Record<number, DayContent>;
}

export interface Campaign {
  id: string;
  slug: string;
  status: CampaignStatus;
  config: CampaignConfig;
  /** Days already opened by this client, as returned by the API. */
  openedDays: number[];
}
