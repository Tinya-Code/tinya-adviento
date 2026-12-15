import { NgStyle, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CalendarStore } from '../../core/state/calendar.store';
import { CampaignStore } from '../../core/state/campaign.store';
import { CalendarOrchestratorService } from '../../core/orchestrators/calendar-orchestrator.service';
import type { CellState } from '../../domain/campaign.types';
import { cellColor, openOrder } from '../../domain/campaign-rules';
import { mapPieces, toGridPieceLayout } from '../../domain/grid-pieces';
import { generarTetris } from '../../domain/random';
import { elementWidth } from '../../features/public/shared/ui/utils/element-width';

interface ShapePieceView {
  dia: number;
  color: string;
  viewBox: string;
  relleno: string;
  borde: string;
  labelStyle: Record<string, string>;
  gridArea?: string;
}

const STATE_LABEL: Record<CellState, string> = {
  abierta: 'abierto',
  libre: 'disponible',
  bloqueada: 'bloqueado',
};

/**
 * Calendar board page. Renders all grid strategies (`clasico`, `mosaico`,
 * `arbol`, `rompecabezas`, `tetris`, `mapa`) and their cells in one place,
 * delegating state to `CalendarStore` and clicks to `CalendarOrchestratorService`.
 */
@Component({
  selector: 'app-calendar-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgStyle, NgTemplateOutlet],
  templateUrl: './calendar-board.html',
  host: { class: 'block' },
})
export class CalendarBoardComponent {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  private readonly orchestrator = inject(CalendarOrchestratorService);
  private readonly width = elementWidth();

  readonly config = computed(() => this.campaign.config());
  readonly orden = computed(() => {
    const config = this.config();
    return config ? openOrder(config) : [];
  });
  readonly separacion = computed(() => this.config()?.diseno.separacion ?? 12);

  readonly gridCols = computed(() => {
    const config = this.config();
    if (!config) return 6;
    return Math.min(config.diseno.columnas, this.width() < 520 ? 4 : 8);
  });

  readonly classicCells = computed(() =>
    this.orden().map((dia, index) => ({ dia, color: cellColor(index) })),
  );

  readonly mosaicRowSize = computed(() =>
    Math.max(64, (this.width() - this.separacion() * (this.gridCols() - 1)) / this.gridCols()),
  );

  readonly mosaicCells = computed(() => {
    const config = this.config();
    if (!config) return [];
    const patron = config.diseno.mosaico;
    return this.orden().map((dia, index) => {
      const [w, h] = (patron[index % patron.length] ?? '1x1').split('x').map(Number);
      return { dia, color: cellColor(index), span: { w: w || 1, h: h || 1 } };
    });
  });

  readonly treeRows = computed(() => {
    const dias = this.orden();
    const filas: number[][] = [];
    for (let i = 0, n = 1; i < dias.length; i += n, n++) {
      filas.push(dias.slice(i, i + n));
    }
    return filas.sort((a, b) => a.length - b.length);
  });

  readonly treeMaxCols = computed(() => Math.max(...this.treeRows().map((f) => f.length), 5));

  readonly puzzleCells = computed<ShapePieceView[]>(() => {
    const config = this.config();
    if (!config) return [];
    const cols = Math.min(config.diseno.columnas, 8);
    const dias = this.orden();
    const filas = Math.ceil(dias.length / cols);
    const geom = shapeGeometry([[0, 0]], 0);
    return dias.map((dia, i) => {
      const f = Math.floor(i / cols);
      const c = i % cols;
      const arriba = f === 0 ? 0 : -signo(f - 1, c);
      const der = c === cols - 1 || i === dias.length - 1 ? 0 : -signo(f, c);
      const abajo = f === filas - 1 || i + cols >= dias.length ? 0 : signo(f, c);
      const izq = c === 0 ? 0 : signo(f, c - 1);
      const d = ladoPuzzle(arriba, der, abajo, izq);
      return {
        dia,
        color: cellColor((f + c) % 2),
        viewBox: geom.viewBox,
        relleno: d,
        borde: d,
        labelStyle: geom.labelStyle,
      };
    });
  });

  readonly shapePieces = computed<ShapePieceView[]>(() => {
    const config = this.config();
    if (!config) return [];
    const dias = this.orden();
    const rawPieces =
      config.diseno.tipo === 'tetris'
        ? generarTetris(
            dias.length,
            this.width() < 520 ? Math.min(config.diseno.tetrisColumnas, 6) : config.diseno.tetrisColumnas,
            config.diseno.semilla,
          )
        : mapPieces(config.diseno.mapa, dias.length);
    const sep = this.separacion();
    return rawPieces.map((celdas, i) => {
      const layout = toGridPieceLayout(celdas, dias[i], i);
      const geom = shapeGeometry(layout.celdas, sep);
      return {
        dia: layout.dia,
        color: layout.color,
        gridArea: layout.gridArea,
        ...geom,
      };
    });
  });

  estado(dia: number): CellState {
    return this.calendar.estado(dia);
  }

  esHoy(dia: number): boolean {
    return this.calendar.esHoy(dia);
  }

  glifo(dia: number): string {
    return this.calendar.glifo(dia);
  }

  etiqueta(dia: number): string {
    return `Día ${dia}: ${STATE_LABEL[this.estado(dia)]}`;
  }

  async abrir(dia: number): Promise<void> {
    await this.orchestrator.abrir(dia);
  }
}

function shapeGeometry(celdas: number[][], separacion: number) {
  const f0 = Math.min(...celdas.map(([f]) => f));
  const c0 = Math.min(...celdas.map(([, c]) => c));
  const norm = celdas.map(([f, c]) => [f - f0, c - c0]);
  const hay = (f: number, c: number) => norm.some(([af, ac]) => af === f && ac === c);
  const alto = Math.max(...norm.map(([f]) => f)) + 1;
  const ancho = Math.max(...norm.map(([, c]) => c)) + 1;
  const m = Math.min(separacion, 16) / 2 + 1;

  let relleno = '';
  let borde = '';
  for (const [f, c] of norm) {
    const arr = hay(f - 1, c);
    const aba = hay(f + 1, c);
    const izq = hay(f, c - 1);
    const der = hay(f, c + 1);
    const l = c * 100 + (izq ? 0 : m);
    const r = c * 100 + 100 - (der ? 0 : m);
    const t = f * 100 + (arr ? 0 : m);
    const b = f * 100 + 100 - (aba ? 0 : m);
    relleno += `M${l - (izq ? 1 : 0)} ${t - (arr ? 1 : 0)}H${r + (der ? 1 : 0)}V${b + (aba ? 1 : 0)}H${l - (izq ? 1 : 0)}Z`;
    if (!arr) borde += `M${l} ${t}H${r}`;
    if (!aba) borde += `M${l} ${b}H${r}`;
    if (!izq) borde += `M${l} ${t}V${b}`;
    if (!der) borde += `M${r} ${t}V${b}`;
  }

  const cf = norm.reduce((a, [f]) => a + f, 0) / norm.length;
  const cc = norm.reduce((a, [, c]) => a + c, 0) / norm.length;
  const [lf, lc] = [...norm].sort(
    (a, b) => Math.hypot(a[0] - cf, a[1] - cc) - Math.hypot(b[0] - cf, b[1] - cc),
  )[0];

  return {
    viewBox: `0 0 ${ancho * 100} ${alto * 100}`,
    relleno,
    borde,
    labelStyle: {
      left: `${(lc / ancho) * 100}%`,
      top: `${(lf / alto) * 100}%`,
      width: `${100 / ancho}%`,
      height: `${100 / alto}%`,
    },
  };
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

function ladoPuzzleSide(
  [x1, y1]: [number, number],
  [x2, y2]: [number, number],
  s: number,
): string {
  if (!s) return `L${x2} ${y2}`;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const p = (t: number, n: number) => `${x1 + dx * t + dy * n * s} ${y1 + dy * t - dx * n * s}`;
  return `L${p(0.37, 0.04)} C${p(0.44, 0.04)} ${p(0.28, 0.23)} ${p(0.5, 0.23)} C${p(0.72, 0.23)} ${p(0.56, 0.04)} ${p(0.63, 0)} L${x2} ${y2}`;
}
