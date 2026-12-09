import { describe, expect, it } from 'vitest';
import { generarTetris } from './random';

describe('generarTetris', () => {
  it('is deterministic: same seed yields identical pieces', () => {
    const a = generarTetris(12, 8, 7);
    const b = generarTetris(12, 8, 7);
    expect(a).toEqual(b);
  });

  it('different seeds can produce a different layout', () => {
    const a = generarTetris(12, 8, 7);
    const b = generarTetris(12, 8, 42);
    let different = false;
    outer: for (let i = 0; i < a.length; i++) {
      for (const celda of a[i]) {
        if (!b[i]?.some((x) => x[0] === celda[0] && x[1] === celda[1])) {
          different = true;
          break outer;
        }
      }
    }
    expect(different).toBe(true);
  });

  it('returns exactly n pieces of exactly 4 cells each', () => {
    const piezas = generarTetris(10, 8, 7);
    expect(piezas).toHaveLength(10);
    for (const pieza of piezas) {
      expect(pieza).toHaveLength(4);
    }
  });

  it('has no overlapping cells', () => {
    const piezas = generarTetris(15, 8, 7);
    const ocupadas = new Set<string>();
    for (const pieza of piezas) {
      for (const [f, c] of pieza) {
        const key = `${f},${c}`;
        expect(ocupadas.has(key)).toBe(false);
        ocupadas.add(key);
      }
    }
  });

  it('keeps every cell within alto x ancho bounds', () => {
    const piezas = generarTetris(12, 8, 7);
    let alto = 0;
    let ancho = 0;
    for (const pieza of piezas) {
      for (const [f, c] of pieza) {
        alto = Math.max(alto, f + 1);
        ancho = Math.max(ancho, c + 1);
      }
    }
    for (const pieza of piezas) {
      for (const [f, c] of pieza) {
        expect(f).toBeLessThan(alto);
        expect(c).toBeLessThan(ancho);
        expect(f).toBeGreaterThanOrEqual(0);
        expect(c).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('the fallback path returns n 2x2 pieces', () => {
    // A board too small to fit n tetrominos forces the 2x2 fallback. With a
    // single day on a 2-wide board the only fitting piece is one 2x2 block.
    const piezas = generarTetris(1, 2, 1);
    expect(piezas).toHaveLength(1);
    const pieza = piezas[0];
    expect(pieza).toHaveLength(4);
    const filas = pieza.map(([f]) => f);
    const cols = pieza.map(([, c]) => c);
    expect(Math.max(...filas) - Math.min(...filas)).toBe(1);
    expect(Math.max(...cols) - Math.min(...cols)).toBe(1);
  });
});
