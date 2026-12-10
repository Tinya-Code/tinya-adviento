import { Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../../domain/campaign-rules';
import { DayCellComponent } from '../day-cell';
import { bindCalendarioDelegados } from '../cell-shared';

/** Tree strategy (`diseno.tipo: 'arbol'`): rows 1, 2, 3… days wide, a ★ star
 * on top, a trunk at the bottom. */
@Component({
  selector: 'app-tree-grid',
  imports: [DayCellComponent],
  templateUrl: './tree-grid.html',
})
export class TreeGridComponent {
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

  private readonly calDelegados = bindCalendarioDelegados(this.calendar);

  readonly estado = this.calDelegados.estado;
  readonly esHoy = this.calDelegados.esHoy;
  readonly glifo = this.calDelegados.glifo;
}
