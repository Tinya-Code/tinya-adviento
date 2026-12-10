import type { CalendarStore } from '../../../core/state/calendar.store';
import type { CellState } from '../../../domain/campaign.types';

/** State → display label, shared by the calendar cells. */
const STATE_LABEL: Record<CellState, string> = {
  abierta: 'abierto',
  libre: 'disponible',
  bloqueada: 'bloqueado',
};

/** `Día N: <estado>` label shared by the calendar cells. */
export function cellEtiqueta(dia: number, estado: CellState): string {
  return `Día ${dia}: ${STATE_LABEL[estado]}`;
}

/** Trivial delegations shared by every calendar strategy component and the board. */
export function bindCalendarioDelegados(calendar: CalendarStore) {
  return {
    estado: (dia: number) => calendar.estado(dia),
    esHoy: (dia: number) => calendar.esHoy(dia),
    glifo: (dia: number) => calendar.glifo(dia),
  };
}
