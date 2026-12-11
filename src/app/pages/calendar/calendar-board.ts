import { Component, computed, inject } from '@angular/core';
import { CalendarStore } from '../../core/state/calendar.store';
import { CampaignStore } from '../../core/state/campaign.store';
import { CalendarOrchestratorService } from '../../core/orchestrators/calendar-orchestrator.service';
import { cellColor, openOrder } from '../../domain/campaign-rules';
import { ClassicGridComponent } from './classic-grid';
import { MosaicGridComponent } from './grids/mosaic-grid';
import { TreeGridComponent } from './grids/tree-grid';
import { PuzzleGridComponent } from './grids/puzzle-grid';
import { TetrisGridComponent } from './grids/tetris-grid';
import { HandMapGridComponent } from './grids/hand-map-grid';
import { bindCalendarioDelegados } from './cell-shared';

/**
 * Calendar board. Picks the grid strategy from `config.diseno.tipo` with
 * `@switch`, falling back to `clasico` for unknown values.
 * Click orchestration delegates to `CalendarOrchestratorService`;
 * cells stay presentational.
 */
@Component({
  selector: 'app-calendar-board',
  imports: [
    ClassicGridComponent,
    MosaicGridComponent,
    TreeGridComponent,
    PuzzleGridComponent,
    TetrisGridComponent,
    HandMapGridComponent,
  ],
  templateUrl: './calendar-board.html',
})
export class CalendarBoardComponent {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  private readonly orchestrator = inject(CalendarOrchestratorService);

  readonly config = computed(() => this.campaign.config());

  /** Day order shared by every strategy, honouring `mezclar`+`semilla`. */
  readonly orden = computed(() => {
    const config = this.config();
    return config ? openOrder(config) : [];
  });

  /** Cell background colour by position, shared by every strategy. */
  readonly colorDe = (index: number) => cellColor(index);

  private readonly calDelegados = bindCalendarioDelegados(this.calendar);

  readonly estado = this.calDelegados.estado;
  readonly esHoy = this.calDelegados.esHoy;
  readonly glifo = this.calDelegados.glifo;

  async abrir(dia: number): Promise<void> {
    await this.orchestrator.abrir(dia);
  }
}
