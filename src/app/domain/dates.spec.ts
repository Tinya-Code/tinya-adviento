import { describe, expect, it } from 'vitest';
import {
  dayDate,
  daysBetween,
  formatDayMonth,
  isSameDay,
  isSameOrAfter,
  parseIsoDate,
  todayInLima,
} from './dates';

describe('parseIsoDate', () => {
  it('parses a YYYY-MM-DD string into a local date', () => {
    expect(parseIsoDate('2026-12-01')).toEqual(new Date(2026, 11, 1));
  });

  it('ignores any time part in the string', () => {
    expect(parseIsoDate('2026-12-24T23:59:59')).toEqual(new Date(2026, 11, 24));
  });
});

describe('todayInLima', () => {
  it('returns the Lima calendar date for an instant before Lima midnight', () => {
    // 03:00Z on Dec 1st is still Nov 30th at 22:00 in America/Lima (UTC-5).
    expect(todayInLima(new Date('2026-12-01T03:00:00Z'))).toEqual(new Date(2026, 10, 30));
  });

  it('rolls over at Lima midnight instead of UTC midnight', () => {
    // 06:00Z on Dec 1st is Dec 1st at 01:00 in America/Lima.
    expect(todayInLima(new Date('2026-12-01T06:00:00Z'))).toEqual(new Date(2026, 11, 1));
  });

  it('returns a date without a time component', () => {
    const d = todayInLima(new Date('2026-12-08T15:45:30Z'));
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(d.getSeconds()).toBe(0);
  });
});

describe('dayDate', () => {
  it('returns the campaign start for day 1', () => {
    expect(dayDate('2026-12-01', 1)).toEqual(new Date(2026, 11, 1));
  });

  it('offsets one calendar day per day number', () => {
    expect(dayDate('2026-12-01', 24)).toEqual(new Date(2026, 11, 24));
    expect(dayDate('2026-12-13', 12)).toEqual(new Date(2026, 11, 24));
  });
});

describe('formatDayMonth', () => {
  it('formats a date in Spanish for the es-PE locale', () => {
    const text = formatDayMonth(new Date(2026, 11, 24));
    expect(text).toContain('24');
    expect(text).toContain('diciembre');
  });
});

describe('daysBetween', () => {
  it('counts whole days between two dates', () => {
    expect(daysBetween(new Date(2026, 11, 1), new Date(2026, 11, 24))).toBe(23);
  });

  it('is negative when the second date is in the past', () => {
    expect(daysBetween(new Date(2026, 11, 24), new Date(2026, 11, 1))).toBe(-23);
  });
});

describe('isSameDay / isSameOrAfter', () => {
  const dec1 = new Date(2026, 11, 1);
  const dec2 = new Date(2026, 11, 2);

  it('compares by calendar date, ignoring the time of day', () => {
    expect(isSameDay(dec1, new Date(2026, 11, 1, 23, 59))).toBe(true);
    expect(isSameDay(dec1, dec2)).toBe(false);
  });

  it('treats equality as available', () => {
    expect(isSameOrAfter(dec1, dec1)).toBe(true);
    expect(isSameOrAfter(dec2, dec1)).toBe(true);
    expect(isSameOrAfter(dec1, dec2)).toBe(false);
  });
});
