import { NgStyle } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import type { CellState } from '../../../domain/campaign.types';

const STATE_LABEL: Record<CellState, string> = {
  abierta: 'abierto',
  libre: 'disponible',
  bloqueada: 'bloqueado',
};

function normalizar(celdas: number[][]): number[][] {
  const f0 = Math.min(...celdas.map(([f]) => f));
  const c0 = Math.min(...celdas.map(([, c]) => c));
  return celdas.map(([f, c]) => [f - f0, c - c0]);
}

/**
 * One shaped calendar cell (port of `tpl-forma`). Renders an SVG piece whose
 * filled/bordered paths follow the occupied cells, with the day label centred
 * on the middle cell. Presentational: state comes from inputs, click reports
 * the day upward. Same accessibility contract as `DayCell`.
 *
 * The parent grid is responsible for placing the piece with `gridArea`;
 * this component normalizes `cells` so the piece always starts at (0, 0).
 */
@Component({
  selector: 'app-shape-cell',
  imports: [NgStyle],
  templateUrl: './shape-cell.html',
})
export class ShapeCell {
  readonly dia = input.required<number>();
  readonly estado = input.required<CellState>();
  readonly esHoy = input(false);
  readonly glifo = input('🎁');
  readonly color = input('var(--primario)');
  /** Piece cells in any coordinate frame; normalized internally to (0, 0). */
  readonly cells = input.required<number[][]>();
  /** Grid separation (px) used to size the inner gaps. */
  readonly separacion = input(12);
  /** Optional override for the filled path data (used by the puzzle strategy). */
  readonly rellenoD = input<string>();
  /** Optional override for the border path data (used by the puzzle strategy). */
  readonly bordeD = input<string>();
  readonly abrir = output<number>();

  readonly etiqueta = computed(() => `Día ${this.dia()}: ${STATE_LABEL[this.estado()]}`);

  /** Normalized cells (min row = 0, min col = 0). */
  readonly normalized = computed(() => normalizar(this.cells()));

  private readonly hay = (f: number, c: number) =>
    this.normalized().some(([af, ac]) => af === f && ac === c);

  readonly alto = computed(() => {
    const rows = this.normalized().map(([f]) => f);
    return Math.max(...rows) + 1;
  });

  readonly ancho = computed(() => {
    const cols = this.normalized().map(([, c]) => c);
    return Math.max(...cols) + 1;
  });

  readonly viewBox = computed(() => `0 0 ${this.ancho() * 100} ${this.alto() * 100}`);

  readonly m = computed(() => Math.min(this.separacion(), 16) / 2 + 1);

  readonly relleno = computed(() => {
    const cells = this.normalized();
    const m = this.m();
    let d = '';
    for (const [f, c] of cells) {
      const arr = this.hay(f - 1, c);
      const aba = this.hay(f + 1, c);
      const izq = this.hay(f, c - 1);
      const der = this.hay(f, c + 1);
      const x = c * 100;
      const y = f * 100;
      const l = x + (izq ? 0 : m);
      const r = x + 100 - (der ? 0 : m);
      const t = y + (arr ? 0 : m);
      const b = y + 100 - (aba ? 0 : m);
      d += `M${l - (izq ? 1 : 0)} ${t - (arr ? 1 : 0)}H${r + (der ? 1 : 0)}V${b + (aba ? 1 : 0)}H${l - (izq ? 1 : 0)}Z`;
    }
    return d;
  });

  readonly borde = computed(() => {
    const cells = this.normalized();
    const m = this.m();
    let d = '';
    for (const [f, c] of cells) {
      const arr = this.hay(f - 1, c);
      const aba = this.hay(f + 1, c);
      const izq = this.hay(f, c - 1);
      const der = this.hay(f, c + 1);
      const x = c * 100;
      const y = f * 100;
      const l = x + (izq ? 0 : m);
      const r = x + 100 - (der ? 0 : m);
      const t = y + (arr ? 0 : m);
      const b = y + 100 - (aba ? 0 : m);
      if (!arr) d += `M${l} ${t}H${r}`;
      if (!aba) d += `M${l} ${b}H${r}`;
      if (!izq) d += `M${l} ${t}V${b}`;
      if (!der) d += `M${r} ${t}V${b}`;
    }
    return d;
  });

  /** Cell closest to the piece's centroid, for centring the day label. */
  readonly labelCell = computed(() => {
    const cells = this.normalized();
    const cf = cells.reduce((a, [f]) => a + f, 0) / cells.length;
    const cc = cells.reduce((a, [, c]) => a + c, 0) / cells.length;
    return [...cells].sort(
      (a, b) => Math.hypot(a[0] - cf, a[1] - cc) - Math.hypot(b[0] - cf, b[1] - cc),
    )[0];
  });

  readonly labelStyle = computed(() => {
    const [lf, lc] = this.labelCell();
    const ancho = this.ancho();
    const alto = this.alto();
    return {
      left: `${(lc / ancho) * 100}%`,
      top: `${(lf / alto) * 100}%`,
      width: `${(100 / ancho)}%`,
      height: `${(100 / alto)}%`,
    };
  });
}
