/**
 * Campaign domain model.
 *
 * This is the cleaned port of `doc/calendario-adviento-v2.html`: prototype
 * tooling is deliberately absent (see doc/PLAN-FASES-ANGULAR.md §2):
 * - no `fechaSimulada` / `modo: 'simulada'` → only `unlockMode: 'fecha' | 'todo'`
 * - no `colores`, `redes`, `contacto` or `canje` groups — `tema` selects a
 *   `TEMAS` preset palette and redemption is QR-only (`canje.vence` is now the
 *   campaign's last day via `campaignEndISO`)
 * - no `imagen` day type — day 6 and day 10 are `enlace`. `video` came back
 *   (S4) as an embedded player driven by `provider` + `videoUrl`.
 */

export type UnlockMode = 'fecha' | 'todo';

export type DayType = 'mensaje' | 'cupon' | 'enlace' | 'video';

/** Embed provider for a `tipo: 'video'` day (S4). */
export type VideoProvider = 'youtube' | 'tiktok' | 'facebook';

export type ThemeKind = 'clasico' | 'polar' | 'dorado' | 'dulce';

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
  prefijo: string;
  /** Legacy data still rendered on coupon tickets (guarded). Not editable; the
   * API template no longer writes it. */
  direccion?: string;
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

export interface SnowConfig {
  activa: boolean;
  cantidad: number;
  velocidad: number;
  tamano: number;
  viento: number;
  color: string;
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
  /** `tipo: 'video'` (S4): which player to embed. */
  provider?: VideoProvider;
  /** Video URL or id for `tipo: 'video'` (S4). */
  videoUrl?: string;
}

export interface CampaignConfig {
  negocio: BusinessConfig;
  pagina: PageConfig;
  /** Chosen palette preset (key of `TEMAS`). Optional: legacy API documents
   * do not carry it; `campaign.store.colores` falls back to `TEMAS['clasico']`. */
  tema?: ThemeKind;
  calendario: CalendarConfig;
  diseno: DesignConfig;
  intro: IntroConfig;
  // `nieve` no viaja más en el config de campaña (adviento-config-cleanup
  // S1): la nieve es UI del frontend (SNOW_DEFAULT / LANDING_CONFIG).
  dias: Record<number, DayContent>;
}

export interface Campaign {
  id: string;
  slug: string;
  status: CampaignStatus;
  /**
   * Tenant binding of the campaign (adviento-config-cleanup S8): the
   * public guard compares it with the session tenant so a session of
   * another business cannot open this URL (both-present rule, S11a).
   */
  tenantId?: string;
  config: CampaignConfig;
  /** Days already opened by this client, as returned by the API. */
  openedDays: number[];
}
