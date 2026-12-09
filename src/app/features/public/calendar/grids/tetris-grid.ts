import { Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../../domain/campaign-rules';
import { generarTetris } from '../../../../domain/random';
import { ShapeCell } from '../shape-cell';

/** Tetris strategy (`diseno.tipo: 'tetris'`): backtracking-generated tetromino
 * pieces placed on the board, deterministically seeded. */
@Component({
  selector: 'app-tetris-grid',
  imports: [ShapeCell],
  templateUrl: './tetris-grid.html',
})
export class TetrisGrid {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  readonly abrir = output<number>();

  readonly dias = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    return openOrder(config);
  });

  readonly columnas = computed(() => {
    const config = this.campaign.config();
    if (!config) return 8;
    let cols = config.diseno.tetrisColumnas;
    if (typeof window !== 'undefined' && window.innerWidth < 520) cols = Math.min(cols, 6);
    return cols;
  });

  readonly piezas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const dias = this.dias();
    return generarTetris(dias.length, this.columnas(), config.diseno.semilla).map((celdas, i) => {
      const filas = celdas.map(([f]) => f);
      const cols = celdas.map(([, c]) => c);
      const f0 = Math.min(...filas);
      const c0 = Math.min(...cols);
      const alto = Math.max(...filas) - f0 + 1;
      const ancho = Math.max(...cols) - c0 + 1;
      const normalizadas = celdas.map(([f, c]) => [f - f0, c - c0]);
      return {
        celdas: normalizadas,
        dia: dias[i],
        color: cellColor(i),
        alto,
        ancho,
        f0,
        c0,
        gridArea: `${f0 + 1} / ${c0 + 1} / span ${alto} / span ${ancho}`,
      };
    });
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
