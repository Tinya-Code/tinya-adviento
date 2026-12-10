import { NgStyle } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { CellState } from '../../../domain/campaign.types';
import { cellEtiqueta } from './cell-shared';

/**
 * One calendar cell (port of `tpl-caja`). Host is `block w-full h-full min-w-0`
 * so the inner `<button>` fills grid tracks and mosaic spans properly.
 */
@Component({
  selector: 'app-day-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgStyle],
  templateUrl: './day-cell.html',
  host: {
    class: 'block h-full w-full min-w-0',
  },
})
export class DayCellComponent {
  readonly dia = input.required<number>();
  readonly estado = input.required<CellState>();
  readonly esHoy = input(false);
  readonly glifo = input('🎁');
  readonly color = input('var(--primario)');
  readonly square = input(false);
  readonly abrir = output<number>();

  readonly etiqueta = computed(() => cellEtiqueta(this.dia(), this.estado()));
}
