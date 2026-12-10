import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { openOrder } from '../../../../domain/campaign-rules';
import { mapPieces, toGridPieceLayout } from '../../../../domain/grid-pieces';
import { ShapeCellComponent } from '../shape-cell';
import { bindCalendarioDelegados } from '../cell-shared';

/**
 * Mapa strategy (`diseno.tipo: 'mapa'`): groups from `diseno.mapa` letters,
 * completing with 2x2 blocks when there are fewer pieces than days.
 */
@Component({
  selector: 'app-hand-map-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ShapeCellComponent],
  templateUrl: './hand-map-grid.html',
})
export class HandMapGridComponent {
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

  private readonly calDelegados = bindCalendarioDelegados(this.calendar);

  readonly estado = this.calDelegados.estado;
  readonly esHoy = this.calDelegados.esHoy;
  readonly glifo = this.calDelegados.glifo;
}
