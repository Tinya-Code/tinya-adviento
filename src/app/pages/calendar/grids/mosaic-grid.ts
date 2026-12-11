import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../domain/campaign-rules';
import { elementWidth } from '../../../features/public/shared/ui/utils/element-width';
import { DayCellComponent } from '../day-cell';
import { bindCalendarioDelegados } from '../cell-shared';

/**
 * Mosaic strategy (`diseno.tipo: 'mosaico'`): variable spans from the
 * `diseno.mosaico` pattern, `grid-flow-dense` packing, auto-sized square rows.
 */
@Component({
  selector: 'app-mosaic-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DayCellComponent],
  templateUrl: './mosaic-grid.html',
  host: { class: 'block' },
})
export class MosaicGridComponent {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  private readonly width = elementWidth();

  readonly columnas = computed(() => {
    const config = this.campaign.config();
    if (!config) return 6;
    return Math.min(config.diseno.columnas, this.width() < 520 ? 4 : 8);
  });

  readonly separacion = computed(() => this.campaign.config()?.diseno.separacion ?? 12);

  readonly rowSize = computed(() =>
    Math.max(64, (this.width() - this.separacion() * (this.columnas() - 1)) / this.columnas()),
  );

  readonly celdas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const patron = config.diseno.mosaico;
    return openOrder(config).map((dia, index) => {
      const [w, h] = (patron[index % patron.length] ?? '1x1').split('x').map(Number);
      return { dia, color: cellColor(index), span: { w: w || 1, h: h || 1 } };
    });
  });

  private readonly calDelegados = bindCalendarioDelegados(this.calendar);

  readonly estado = this.calDelegados.estado;
  readonly esHoy = this.calDelegados.esHoy;
  readonly glifo = this.calDelegados.glifo;

  readonly abrir = output<number>();
}
