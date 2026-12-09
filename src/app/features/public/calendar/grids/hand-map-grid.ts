import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { openOrder } from '../../../../domain/campaign-rules';
import { mapPieces, toGridPieceLayout } from '../../../../domain/grid-pieces';
import { ShapeCell } from '../shape-cell';

/**
 * Mapa strategy (`diseno.tipo: 'mapa'`): groups from `diseno.mapa` letters,
 * completing with 2x2 blocks when there are fewer pieces than days.
 */
@Component({
  selector: 'app-hand-map-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ShapeCell],
  templateUrl: './hand-map-grid.html',
})
export class HandMapGrid {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  readonly abrir = output<number>();

  readonly piezas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const dias = openOrder(config);
    return mapPieces(config.diseno.mapa, dias.length).map((celdas, i) =>
      toGridPieceLayout(celdas, dias[i], i),
    );
  });

  readonly separacion = computed(() => {
    const config = this.campaign.config();
    return config ? config.diseno.separacion : 12;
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
}
