import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { openOrder } from '../../../../domain/campaign-rules';
import { toGridPieceLayout } from '../../../../domain/grid-pieces';
import { generarTetris } from '../../../../domain/random';
import { elementWidth } from '../../../../shared/ui/utils/element-width';
import { ShapeCellComponent } from '../shape-cell';
import { bindCalendarioDelegados } from '../cell-shared';

/**
 * Tetris strategy (`diseno.tipo: 'tetris'`): backtracking-generated tetromino
 * pieces placed on the board, deterministically seeded.
 */
@Component({
  selector: 'app-tetris-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ShapeCellComponent],
  templateUrl: './tetris-grid.html',
})
export class TetrisGridComponent {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  private readonly width = elementWidth();
  readonly abrir = output<number>();

  readonly dias = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    return openOrder(config);
  });

  readonly columnas = computed(() => {
    const config = this.campaign.config();
    if (!config) return 8;
    const cols = config.diseno.tetrisColumnas;
    return this.width() < 520 ? Math.min(cols, 6) : cols;
  });

  readonly piezas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const dias = this.dias();
    return generarTetris(dias.length, this.columnas(), config.diseno.semilla).map((celdas, i) =>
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
