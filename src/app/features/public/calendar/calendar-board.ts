import { Component, computed, inject } from '@angular/core';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';
import { ModalService } from '../shell/modal';
import { EffectsService } from '../shell/effects.service';
import { contentOf, isAvailable, cellColor, openOrder } from '../../../domain/campaign-rules';
import { ClassicGrid } from './classic-grid';
import { MosaicGrid } from './grids/mosaic-grid';
import { TreeGrid } from './grids/tree-grid';
import { PuzzleGrid } from './grids/puzzle-grid';
import { TetrisGrid } from './grids/tetris-grid';
import { HandMapGrid } from './grids/hand-map-grid';
import { ModalComponent } from '../shell/modal';

/**
 * Calendar board. Picks the grid strategy from `config.diseno.tipo` with
 * `@switch`, falling back to `clasico` for unknown values
 * (`DISENOS[tipo] || DISENOS.clasico`). `openOrder(config)` supplies the day
 * order to every strategy.
 *
 * Click orchestration lives here; cells stay presentational. On any cell
 * click it opens the day in the store, fires the day effect once (Contract
 * B) and opens the modal (Contract A).
 */
@Component({
  selector: 'app-calendar-board',
  imports: [
    ClassicGrid,
    MosaicGrid,
    TreeGrid,
    PuzzleGrid,
    TetrisGrid,
    HandMapGrid,
    ModalComponent,
  ],
  templateUrl: './calendar-board.html',
})
export class CalendarBoard {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  private readonly modal = inject(ModalService);
  private readonly effects = inject(EffectsService);

  readonly config = computed(() => this.campaign.config());

  /** Day order shared by every strategy, honouring `mezclar`+`semilla`. */
  readonly orden = computed(() => {
    const config = this.config();
    return config ? openOrder(config) : [];
  });

  /** Cell background colour by position, shared by every strategy. */
  readonly colorDe = (index: number) => cellColor(index);

  estado(dia: number) {
    return this.calendar.estado(dia);
  }

  esHoy(dia: number) {
    return this.calendar.esHoy(dia);
  }

  glifo(dia: number) {
    return this.calendar.glifo(dia);
  }

  async abrir(dia: number): Promise<void> {
    const config = this.config();
    if (!config) return;
    const nueva =
      isAvailable(config.calendario, dia, this.campaign.today()) &&
      !this.calendar.abiertos().includes(dia);

    await this.calendar.abrir(dia);

    if (nueva) {
      this.effects.dia(contentOf(config, dia).tipo);
    }
    this.modal.open({ kind: 'dia', dia });
  }
}
