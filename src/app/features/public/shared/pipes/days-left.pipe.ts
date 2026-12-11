import { Pipe, PipeTransform } from '@angular/core';
import { daysBetween, parseIsoDate, todayInLima } from '../../../../domain/dates';

/**
 * `daysLeft` pipe (PLAN-FASES §5.3): presentation only — the API decides
 * validity, this just renders `"quedan 23 días" | "vence hoy" | "vencido"`.
 *
 * Impure because the result depends on the current date, not only on the
 * input value. The optional `today` parameter exists for deterministic tests.
 */
@Pipe({ name: 'daysLeft', standalone: true, pure: false })
export class DaysLeftPipe implements PipeTransform {
  transform(value: string | Date | null | undefined, today: Date = todayInLima()): string {
    if (!value) return '';
    const target = value instanceof Date ? value : parseIsoDate(value);
    if (Number.isNaN(target.getTime())) return '';

    const days = daysBetween(today, target);
    if (days > 0) return `quedan ${days} día${days > 1 ? 's' : ''}`;
    if (days === 0) return 'vence hoy';
    return 'vencido';
  }
}
