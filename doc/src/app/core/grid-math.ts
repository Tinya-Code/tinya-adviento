export type Cell = [number, number];
type P = [number, number];
export interface ShapeVM {
  fill: string; border: string; viewBox: string; stroke: number; gridArea?: string;
  label: { left: string; top: string; width: string; height: string };
}

export const themeColor = (i: number) => ['var(--primario)', 'var(--secundario)',
  'color-mix(in srgb,var(--primario) 60%,#000)', 'color-mix(in srgb,var(--secundario) 65%,var(--acento))'][i % 4];

export const seeded = (seed: number) => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const shuffle = <T>(arr: T[], rnd: () => number): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** Lado de pieza de puzzle: pestaña (1), hueco (-1) o plano (0). */
export function puzzleSide([x1, y1]: P, [x2, y2]: P, sign: number): string {
  if (!sign) return `L${x2} ${y2}`;
  const dx = x2 - x1, dy = y2 - y1, p = (t: number, n: number) => `${x1 + dx * t + dy * n * sign} ${y1 + dy * t - dx * n * sign}`;
  return `L${p(.37, 0)} C${p(.44, .04)} ${p(.28, .23)} ${p(.5, .23)} C${p(.72, .23)} ${p(.56, .04)} ${p(.63, 0)} L${x2} ${y2}`;
}
export function puzzlePiece(i: number, cols: number, total: number): ShapeVM {
  const rows = Math.ceil(total / cols), f = Math.floor(i / cols), c = i % cols;
  const sg = (a: number, b: number) => (a + b) % 2 ? 1 : -1;
  const up = f === 0 ? 0 : -sg(f - 1, c), right = (c === cols - 1 || i === total - 1) ? 0 : -sg(f, c);
  const down = (f === rows - 1 || i + cols >= total) ? 0 : sg(f, c), left = c === 0 ? 0 : sg(f, c - 1);
  const d = `M0 0 ${puzzleSide([0, 0], [100, 0], up)} ${puzzleSide([100, 0], [100, 100], right)} ${puzzleSide([100, 100], [0, 100], down)} ${puzzleSide([0, 100], [0, 0], left)}Z`;
  return { fill: d, border: d, viewBox: '0 0 100 100', stroke: 1.5, label: { left: '0', top: '0', width: '100%', height: '100%' } };
}

/** Pieza formada por celdas (Tetris y mapa): contorno, relleno, área de grilla y celda del número. */
export function cellsPiece(cells: Cell[], gap: number): ShapeVM {
  const rows = cells.map(c => c[0]), cols = cells.map(c => c[1]);
  const f0 = Math.min(...rows), c0 = Math.min(...cols), h = Math.max(...rows) - f0 + 1, w = Math.max(...cols) - c0 + 1;
  const has = (f: number, c: number) => cells.some(x => x[0] === f && x[1] === c);
  const m = Math.min(gap, 16) / 2 + 1; let fill = '', border = '';
  for (const [f, c] of cells) {
    const u = has(f - 1, c), d = has(f + 1, c), l = has(f, c - 1), r = has(f, c + 1);
    const x = (c - c0) * 100, y = (f - f0) * 100, L = x + (l ? 0 : m), Rr = x + 100 - (r ? 0 : m), T = y + (u ? 0 : m), B = y + 100 - (d ? 0 : m);
    fill += `M${L - (l ? 1 : 0)} ${T - (u ? 1 : 0)}H${Rr + (r ? 1 : 0)}V${B + (d ? 1 : 0)}H${L - (l ? 1 : 0)}Z`;
    if (!u) border += `M${L} ${T}H${Rr}`; if (!d) border += `M${L} ${B}H${Rr}`;
    if (!l) border += `M${L} ${T}V${B}`; if (!r) border += `M${Rr} ${T}V${B}`;
  }
  const cf = rows.reduce((a, b) => a + b) / rows.length, cc = cols.reduce((a, b) => a + b) / cols.length;
  const [lf, lc] = [...cells].sort((a, b) => Math.hypot(a[0] - cf, a[1] - cc) - Math.hypot(b[0] - cf, b[1] - cc))[0];
  return {
    fill, border, viewBox: `0 0 ${w * 100} ${h * 100}`, stroke: 5, gridArea: `${f0 + 1} / ${c0 + 1} / span ${h} / span ${w}`,
    label: { left: (lc - c0) * 100 / w + '%', top: (lf - f0) * 100 / h + '%', width: 100 / w + '%', height: 100 / h + '%' }
  };
}

/** Piezas definidas por un mapa de texto (cada letra = una pieza). Completa con bloques 2x2. */
export function mapPieces(rows: string[], count: number): { pieces: Cell[][]; width: number } {
  const lines = rows.filter(Boolean), groups: Record<string, Cell[]> = {};
  lines.forEach((txt, f) => [...txt].forEach((ch, c) => { if (ch !== '.' && ch !== ' ') (groups[ch] ??= []).push([f, c]); }));
  const pieces = Object.values(groups), width = Math.max(4, ...lines.map(l => l.length)), per = Math.floor(width / 2);
  for (let k = 0; pieces.length < count; k++) {
    const f = lines.length + Math.floor(k / per) * 2, c = (k % per) * 2;
    pieces.push([[f, c], [f, c + 1], [f + 1, c], [f + 1, c + 1]]);
  }
  return { pieces, width };
}

/** Rellena un tablero con n tetrominós distintos (backtracking con semilla). */
export function generateTetris(n: number, width: number, seed: number): Cell[][] {
  const base: Cell[][] = [[[0,0],[0,1],[0,2],[0,3]],[[0,0],[0,1],[1,0],[1,1]],[[0,0],[0,1],[0,2],[1,1]],[[0,0],[1,0],[2,0],[2,1]],[[0,1],[1,1],[2,1],[2,0]],[[0,1],[0,2],[1,0],[1,1]],[[0,0],[0,1],[1,1],[1,2]]];
  const forms = new Map<string, Cell[]>();
  for (let f of base) for (let r = 0; r < 4; r++) {
    const mf = Math.min(...f.map(c => c[0])), first = Math.min(...f.filter(c => c[0] === mf).map(c => c[1]));
    const norm = f.map(([a, b]) => [a - mf, b - first] as Cell).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    forms.set(JSON.stringify(norm), norm); f = f.map(([a, b]) => [b, -a] as Cell);
  }
  const list = [...forms.values()];
  for (let attempt = 0; attempt < 80; attempt++) {
    const rnd = seeded(seed * 97 + attempt), height = Math.ceil(n * 4 / width) + (attempt > 40 ? 1 : 0);
    const g = Array.from({ length: height }, () => Array(width).fill(false) as boolean[]), pieces: Cell[][] = [];
    let holes = height * width - n * 4, steps = 0;
    const solve = (pos: number): boolean => {
      if (pieces.length === n) return true;
      if (++steps > 6000 || pos >= height * width) return false;
      const f = Math.floor(pos / width), c = pos % width;
      if (g[f][c]) return solve(pos + 1);
      for (const form of shuffle(list, rnd)) {
        const cells = form.map(([a, b]) => [f + a, c + b] as Cell);
        if (!cells.every(([a, b]) => a < height && b >= 0 && b < width && !g[a][b])) continue;
        cells.forEach(([a, b]) => g[a][b] = true); pieces.push(cells);
        if (solve(pos + 1)) return true;
        cells.forEach(([a, b]) => g[a][b] = false); pieces.pop();
      }
      if (holes > 0 && f >= height - 2) { holes--; g[f][c] = true; const ok = solve(pos + 1); g[f][c] = false; holes++; return ok; }
      return false;
    };
    if (solve(0)) return pieces;
  }
  const per = Math.floor(width / 2);
  return Array.from({ length: n }, (_, i) => { const f = Math.floor(i / per) * 2, c = (i % per) * 2; return [[f, c], [f, c + 1], [f + 1, c], [f + 1, c + 1]] as Cell[]; });
}
