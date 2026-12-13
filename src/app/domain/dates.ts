/**
 * Calendar math for the campaign. Pure functions, no DOM, no store.
 *
 * Every date is handled as a calendar date (no time component) and "today"
 * is resolved in the campaign's timezone (America/Lima) instead of trusting
 * the visitor's device clock offset.
 */

export const CAMPAIGN_TIMEZONE = 'America/Lima';

const limaParts = new Intl.DateTimeFormat('en-US', {
  timeZone: CAMPAIGN_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Parses `YYYY-MM-DD` (time parts are ignored) into a local calendar date. */
export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Today's calendar date in the campaign timezone. */
export function todayInLima(now: Date = new Date()): Date {
  const parts = limaParts.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');
  return new Date(get('year'), get('month') - 1, get('day'));
}

/** Date of day `dia` counted from the campaign start (day 1 = start). */
export function dayDate(fechaInicio: string, dia: number): Date {
  const date = parseIsoDate(fechaInicio);
  date.setDate(date.getDate() + dia - 1);
  return date;
}

/** `es-PE` long form without the year, e.g. `24 de diciembre`. */
export function formatDayMonth(date: Date): string {
  return date.toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
}

/** Whole days from `a` to `b` (negative when `b` is in the past). */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** `fechaInicio` plus `dias` calendar days, formatted `YYYY-MM-DD`. */
export function addDaysToIsoDate(fechaInicio: string, dias: number): string {
  const date = parseIsoDate(fechaInicio);
  date.setDate(date.getDate() + dias);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Same calendar date, ignoring the time of day. */
export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** `a >= b` compared as calendar dates. */
export function isSameOrAfter(a: Date, b: Date): boolean {
  if (a.getFullYear() !== b.getFullYear()) return a.getFullYear() > b.getFullYear();
  if (a.getMonth() !== b.getMonth()) return a.getMonth() > b.getMonth();
  return a.getDate() >= b.getDate();
}
