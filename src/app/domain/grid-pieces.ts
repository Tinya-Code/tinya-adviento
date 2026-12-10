import { cellColor } from './campaign-rules';

export type GridCoord = readonly number[];

export interface GridPieceLayout {
  celdas: number[][];
  dia: number;
  color: string;
  alto: number;
  ancho: number;
  f0: number;
  c0: number;
  gridArea: string;
}

/**
 * Normalizes raw cell coordinates into a CSS Grid `gridArea` + local SVG
 * coordinates shared by `TetrisGridComponent` and `HandMapGridComponent`.
 */
export function toGridPieceLayout(
  celdas: readonly GridCoord[],
  dia: number,
  index: number,
): GridPieceLayout {
  const filas = celdas.map(([f]) => f);
  const cols = celdas.map(([, c]) => c);
  const f0 = Math.min(...filas);
  const c0 = Math.min(...cols);
  const alto = Math.max(...filas) - f0 + 1;
  const ancho = Math.max(...cols) - c0 + 1;
  return {
    celdas: celdas.map(([f, c]) => [f - f0, c - c0]),
    dia,
    color: cellColor(index),
    alto,
    ancho,
    f0,
    c0,
    gridArea: `${f0 + 1} / ${c0 + 1} / span ${alto} / span ${ancho}`,
  };
}

/**
 * Extracts piece coordinate groups from a text map (`diseno.mapa`) and
 * pads with 2x2 blocks until `count` pieces are available.
 */
export function mapPieces(rows: readonly string[], count: number): GridCoord[][] {
  const lines = rows.filter(Boolean);
  const groups: Record<string, [number, number][]> = {};
  lines.forEach((txt, f) => {
    for (const [c, ch] of [...txt].entries()) {
      if (ch !== '.' && ch !== ' ') {
        (groups[ch] ??= []).push([f, c]);
      }
    }
  });
  const pieces: [number, number][][] = Object.values(groups);
  const width = Math.max(4, ...lines.map((l) => l.length));
  const per = Math.floor(width / 2);
  let k = 0;
  while (pieces.length < count) {
    const f = lines.length + Math.floor(k / per) * 2;
    const c = (k % per) * 2;
    pieces.push([
      [f, c],
      [f, c + 1],
      [f + 1, c],
      [f + 1, c + 1],
    ]);
    k++;
  }
  return pieces.slice(0, count);
}
