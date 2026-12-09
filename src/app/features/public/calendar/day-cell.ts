import { NgStyle } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import type { CellState } from '../../../domain/campaign.types';

const STATE_LABEL: Record<CellState, string> = {
  abierta: 'abierto',
  libre: 'disponible',
  bloqueada: 'bloqueado',
};

/**
 * One calendar cell (port of `tpl-caja`). It is presentational: the state
 * comes from `CalendarStore`, the click just reports the day upward.
 */
@Component({
  selector: 'app-day-cell',
  imports: [NgStyle],
  templateUrl: './day-cell.html',
})
export class DayCell {
  readonly dia = input.required<number>();
  readonly estado = input.required<CellState>();
  readonly esHoy = input(false);
  readonly glifo = input('🎁');
  readonly color = input('var(--primario)');
  readonly abrir = output<number>();

  readonly etiqueta = computed(() => `Día ${this.dia()}: ${STATE_LABEL[this.estado()]}`);
}
