import { Component, DestroyRef, computed, inject, output, signal } from '@angular/core';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../domain/campaign-rules';
import { DayCellComponent } from './day-cell';
import { bindCalendarioDelegados } from './cell-shared';

/** Classic square grid strategy (`diseno.tipo: 'clasico'`). */
@Component({
  selector: 'app-classic-grid',
  imports: [DayCellComponent],
  templateUrl: './classic-grid.html',
})
export class ClassicGridComponent {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);

  /** Below 520px the prototype caps the board at 4 columns. */
  private readonly narrow = signal(false);

  readonly columnas = computed(() => {
    const config = this.campaign.config();
    if (!config) return 6;
    return Math.min(config.diseno.columnas, this.narrow() ? 4 : 8);
  });

  readonly celdas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    return openOrder(config).map((dia, index) => ({ dia, color: cellColor(index) }));
  });

  constructor() {
    const media =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(max-width: 519px)')
        : null;
    if (!media) return;

    this.narrow.set(media.matches);
    const onChange = (event: MediaQueryListEvent) => this.narrow.set(event.matches);
    media.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => media.removeEventListener('change', onChange));
  }

  readonly abrir = output<number>();

  private readonly calDelegados = bindCalendarioDelegados(this.calendar);

  readonly estado = this.calDelegados.estado;
  readonly esHoy = this.calDelegados.esHoy;
  readonly glifo = this.calDelegados.glifo;
}
