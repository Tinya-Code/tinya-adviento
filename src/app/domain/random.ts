/** Deterministic PRNG (mulberry32) so a seeded shuffle is reproducible. */
export function seededRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle driven by `seed`; the input array is never mutated. */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  return shuffleWith(items, seededRandom(seed));
}

/** Fisher-Yates shuffle driven by an arbitrary `randomFn`; the input array is never mutated. */
export function shuffleWith<T>(items: readonly T[], randomFn: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Generates `n` tetromino pieces on an `ancho`-wide board using seeded
 * backtracking (6000-step budget, 80 attempts), falling back to 2x2 blocks.
 * Port of `generarTetris` from `doc/calendario-adviento-v2.html`. */
export function generarTetris(n: number, ancho: number, semilla: number): number[][][] {
  const base: number[][][] = [
    [[0, 0], [0, 1], [0, 2], [0, 3]],
    [[0, 0], [0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [2, 1]],
    [[0, 1], [1, 1], [2, 1], [2, 0]],
    [[0, 1], [0, 2], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ];

  const formas = new Map<string, number[][]>();
  for (let f of base) {
    for (let r = 0; r < 4; r++) {
      const mf = Math.min(...f.map((c) => c[0]));
      const primera = Math.min(...f.filter((c) => c[0] === mf).map((c) => c[1]));
      const norm = f
        .map(([a, b]) => [a - mf, b - primera])
        .sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      formas.set(JSON.stringify(norm), norm);
      f = f.map(([a, b]) => [b, -a]);
    }
  }

  const lista = [...formas.values()];

  for (let intento = 0; intento < 80; intento++) {
    const rnd = seededRandom(semilla * 97 + intento);
    const alto = Math.ceil((n * 4) / ancho) + (intento > 40 ? 1 : 0);
    const g = Array.from({ length: alto }, () => Array(ancho).fill(false));
    const piezas: number[][][] = [];
    let huecos = alto * ancho - n * 4;
    let pasos = 0;

    const resolver = (pos: number): boolean => {
      if (piezas.length === n) return true;
      if (++pasos > 6000 || pos >= alto * ancho) return false;
      const f = Math.floor(pos / ancho);
      const c = pos % ancho;
      if (g[f][c]) return resolver(pos + 1);

      for (const forma of shuffleWith(lista, rnd)) {
        const celdas = forma.map(([a, b]) => [f + a, c + b]);
        if (!celdas.every(([a, b]) => a < alto && b >= 0 && b < ancho && !g[a][b])) continue;
        celdas.forEach(([a, b]) => (g[a][b] = true));
        piezas.push(celdas);
        if (resolver(pos + 1)) return true;
        celdas.forEach(([a, b]) => (g[a][b] = false));
        piezas.pop();
      }

      if (huecos > 0 && f >= alto - 2) {
        huecos--;
        g[f][c] = true;
        const ok = resolver(pos + 1);
        g[f][c] = false;
        huecos++;
        return ok;
      }
      return false;
    };

    if (resolver(0)) return piezas;
  }

  const por = Math.floor(ancho / 2);
  return Array.from({ length: n }, (_, i) => {
    const f = Math.floor(i / por) * 2;
    const c = (i % por) * 2;
    return [
      [f, c],
      [f, c + 1],
      [f + 1, c],
      [f + 1, c + 1],
    ];
  });
}
