import { Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../../domain/campaign-rules';
import { DayCell } from '../day-cell';

/** Tree strategy (`diseno.tipo: 'arbol'`): rows 1, 2, 3… days wide, a ★ star
 * on top, a trunk at the bottom. */
@Component({
  selector: 'app-tree-grid',
  imports: [DayCell],
  templateUrl: './tree-grid.html',
})
export class TreeGrid {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  readonly abrir = output<number>();

  readonly filas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const dias = openOrder(config);
    const filas: number[][] = [];
    let i = 0;
    let n = 1;
    while (i < dias.length) {
      filas.push(dias.slice(i, i + n));
      i += n;
      n++;
    }
    filas.sort((a, b) => a.length - b.length);
    return filas;
  });

  readonly maxCols = computed(() => Math.max(...this.filas().map((f) => f.length), 5));

  estado(dia: number) {
    return this.calendar.estado(dia);
  }

  esHoy(dia: number) {
    return this.calendar.esHoy(dia);
  }

  glifo(dia: number) {
    return this.calendar.glifo(dia);
  }
}
