import { CELL_COLORS, TIPOS } from './campaign.constants';
import type {
  CalendarConfig,
  CampaignConfig,
  DayContent,
  GreetingMoment,
} from './campaign.types';
import {
  addDaysToIsoDate,
  dayDate,
  daysBetween,
  formatDayMonth,
  isSameDay,
  isSameOrAfter,
} from './dates';
import { shuffle } from './random';

/** Day numbers of the campaign, always clamped to 1–31. */
export function daysOf(calendario: CalendarConfig): number[] {
  const total = Math.max(1, Math.min(31, calendario.totalDias || 1));
  return Array.from({ length: total }, (_, i) => i + 1);
}

/** A day is open when the campaign unlocks everything, or its date has arrived. */
export function isAvailable(calendario: CalendarConfig, dia: number, today: Date): boolean {
  return calendario.unlockMode === 'todo' || isSameOrAfter(today, dayDate(calendario.fechaInicio, dia));
}

/** Only meaningful when the campaign follows the real date. */
export function isToday(calendario: CalendarConfig, dia: number, today: Date): boolean {
  return calendario.unlockMode !== 'todo' && isSameDay(today, dayDate(calendario.fechaInicio, dia));
}

/** Content of a day, with the default surprise when the campaign has none. */
export function contentOf(config: CampaignConfig, dia: number): DayContent {
  return config.dias[dia] ?? { tipo: 'mensaje', titulo: 'Sorpresa', icono: '🎁', texto: '' };
}

/** Cell order, honouring the optional seeded shuffle. */
export function openOrder(config: CampaignConfig): number[] {
  const dias = daysOf(config.calendario);
  return config.diseno.mezclar ? shuffle(dias, config.diseno.semilla) : dias;
}

/** Background color of a cell by its position in the grid. */
export function cellColor(index: number): string {
  return CELL_COLORS[index % CELL_COLORS.length];
}

/** Icon shown on a cell: content type icon once opened, lock while blocked. */
export function cellGlyph(config: CampaignConfig, dia: number, abierto: boolean, disponible: boolean): string {
  if (abierto) return TIPOS[contentOf(config, dia).tipo]?.icono ?? '🎁';
  return disponible ? config.diseno.icono : '🔒';
}

/** Picks the greeting that makes sense for the given date. */
export function greetingMoment(config: CampaignConfig, today: Date): GreetingMoment {
  const month = today.getMonth();
  const day = today.getDate();
  if (month === 11 && (day === 24 || day === 25)) return 'navidad';
  if ((month === 11 && day === 31) || (month === 0 && day <= 6)) return 'anioNuevo';

  const start = dayDate(config.calendario.fechaInicio, 1);
  const end = dayDate(config.calendario.fechaInicio, config.calendario.totalDias);
  if (isSameOrAfter(today, start) && isSameOrAfter(end, today)) return 'campana';

  const falta = daysBetween(today, start);
  return falta > 0 && falta <= 45 ? 'antes' : 'cualquier';
}

/** Renders the greeting message with `{negocio}`, `{faltan}` and `{inicio}`. */
export function greetingText(config: CampaignConfig, today: Date): string {
  let navidad = new Date(today.getFullYear(), 11, 25);
  if (today.getTime() > navidad.getTime()) navidad.setFullYear(navidad.getFullYear() + 1);
  const faltan = Math.round((navidad.getTime() - today.getTime()) / 86_400_000);

  const vars: Record<string, string> = {
    negocio: config.negocio.nombre,
    faltan: faltan === 1 ? '1 día' : `${faltan} días`,
    inicio: formatDayMonth(dayDate(config.calendario.fechaInicio, 1)),
  };

  const template = config.intro.mensajes[greetingMoment(config, today)] ?? '';
  return template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}

/** Header counter: how many days were opened among the available ones. */
export function counterText(
  config: CampaignConfig,
  disponibles: number,
  abiertos: number,
): string {
  return disponibles > 0
    ? `Abriste ${abiertos} de ${disponibles} disponibles`
    : `Empieza el ${formatDayMonth(dayDate(config.calendario.fechaInicio, 1))}`;
}

/** Last campaign day (`YYYY-MM-DD`): day `totalDias` starting at `fechaInicio`. */
export function campaignEndISO(calendario: CalendarConfig): string {
  return addDaysToIsoDate(calendario.fechaInicio, Math.max(1, calendario.totalDias) - 1);
}
