import { Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../../domain/campaign-rules';
import { ShapeCellComponent } from '../shape-cell';
import { bindCalendarioDelegados } from '../cell-shared';

/** Puzzle strategy (`diseno.tipo: 'rompecabezas'`): one SVG piece per cell,
 * interlocking edges via `ladoPuzzle`, alternating `(f+c)%2` colour index. */
@Component({
  selector: 'app-puzzle-grid',
  imports: [ShapeCellComponent],
  templateUrl: './puzzle-grid.html',
})
export class PuzzleGridComponent {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  readonly abrir = output<number>();

  readonly columnas = computed(() => {
    const config = this.campaign.config();
    if (!config) return 6;
    return Math.min(config.diseno.columnas, 8);
  });

  readonly filas = computed(() => {
    const config = this.campaign.config();
    if (!config) return 1;
    const dias = openOrder(config);
    return Math.ceil(dias.length / this.columnas());
  });

  readonly celdas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const cols = this.columnas();
    const filas = this.filas();
    const dias = openOrder(config);
    const celdas: { dia: number; color: string; d: string }[] = [];
    dias.forEach((dia, i) => {
      const f = Math.floor(i / cols);
      const c = i % cols;
      const arriba = f === 0 ? 0 : -signo(f - 1, c);
      const der = c === cols - 1 || i === dias.length - 1 ? 0 : -signo(f, c);
      const abajo = f === filas - 1 || i + cols >= dias.length ? 0 : signo(f, c);
      const izq = c === 0 ? 0 : signo(f, c - 1);
      const d = ladoPuzzle(arriba, der, abajo, izq);
      celdas.push({ dia, color: cellColor((f + c) % 2), d });
    });
    return celdas;
  });

  private readonly calDelegados = bindCalendarioDelegados(this.calendar);

  readonly estado = this.calDelegados.estado;
  readonly esHoy = this.calDelegados.esHoy;
  readonly glifo = this.calDelegados.glifo;
}

function signo(a: number, b: number): number {
  return (a + b) % 2 ? 1 : -1;
}

function ladoPuzzle(arriba: number, der: number, abajo: number, izq: number): string {
  return (
    `M0 0 ${ladoPuzzleSide([0, 0], [100, 0], arriba)}` +
    ` ${ladoPuzzleSide([100, 0], [100, 100], der)}` +
    ` ${ladoPuzzleSide([100, 100], [0, 100], abajo)}` +
    ` ${ladoPuzzleSide([0, 100], [0, 0], izq)}Z`
  );
}

function ladoPuzzleSide([x1, y1]: [number, number], [x2, y2]: [number, number], signo: number): string {
  if (!signo) return `L${x2} ${y2}`;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const p = (t: number, n: number) =>
    `${x1 + dx * t + dy * n * signo} ${y1 + dy * t - dx * n * signo}`;
  return `L${p(0.37, 0.04)} C${p(0.44, 0.04)} ${p(0.28, 0.23)} ${p(0.5, 0.23)} C${p(0.72, 0.23)} ${p(0.56, 0.04)} ${p(0.63, 0)} L${x2} ${y2}`;
}
