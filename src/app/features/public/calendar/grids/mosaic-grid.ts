import { Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../../domain/campaign-rules';
import { DayCell } from '../day-cell';

/** Mosaic strategy (`diseno.tipo: 'mosaico'`): variable spans from the
 * `diseno.mosaico` pattern, `grid-flow-dense` packing, auto-sized rows. */
@Component({
  selector: 'app-mosaic-grid',
  imports: [DayCell],
  templateUrl: './mosaic-grid.html',
})
export class MosaicGrid {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);

  readonly columnas = computed(() => {
    const config = this.campaign.config();
    if (!config) return 6;
    return Math.min(config.diseno.columnas, 8);
  });

  readonly celdas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const patron = config.diseno.mosaico;
    return openOrder(config).map((dia, index) => {
      const [w, h] = (patron[index % patron.length] ?? '1x1').split('x').map(Number);
      return { dia, color: cellColor(index), span: { w: w || 1, h: h || 1 } };
    });
  });

  estado(dia: number) {
    return this.calendar.estado(dia);
  }

  esHoy(dia: number) {
    return this.calendar.esHoy(dia);
  }

  glifo(dia: number) {
    return this.calendar.glifo(dia);
  }

  readonly abrir = output<number>();
}
