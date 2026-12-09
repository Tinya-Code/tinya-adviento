import { describe, expect, it } from 'vitest';
import {
  ahorro,
  descuentoMaximo,
  descuentosCompuestos,
  margen,
  pctDescuento,
  precioFinal,
  precioNormal,
  promoNxM,
} from './discount';

describe('precioFinal', () => {
  it('F = P × (1 − d/100): 100 con 20 % → 80', () => {
    expect(precioFinal(100, 20)).toBe(80);
  });
});

describe('ahorro', () => {
  it('P − F: 100 y 80 → 20', () => {
    expect(ahorro(100, 80)).toBe(20);
  });
});

describe('pctDescuento', () => {
  it('(P − F) / P × 100: 100 y 80 → 20', () => {
    expect(pctDescuento(100, 80)).toBe(20);
  });
});

describe('precioNormal', () => {
  it('F / (1 − d/100): 80 con 20 % → 100', () => {
    expect(precioNormal(80, 20)).toBe(100);
  });
});

describe('promoNxM', () => {
  it('2×1 → 50 %', () => {
    expect(promoNxM(2, 1)).toBe(50);
  });

  it('3×2 → 33,33 %', () => {
    expect(promoNxM(3, 2)).toBeCloseTo(33.33);
  });
});

describe('margen', () => {
  it('(F − C) / F × 100: final 80, costo 50 → 37,5', () => {
    expect(margen(80, 50)).toBe(37.5);
  });
});

describe('descuentoMaximo', () => {
  it('(P − C) / P × 100: 100 y 50 → 50', () => {
    expect(descuentoMaximo(100, 50)).toBe(50);
  });

  it('se clampea en 0 cuando el costo supera el precio: 100 y 150 → 0', () => {
    expect(descuentoMaximo(100, 150)).toBe(0);
  });
});

describe('descuentosCompuestos', () => {
  it('20 % + 10 % = 28 %, no 30 %', () => {
    expect(descuentosCompuestos([20, 10])).toBeCloseTo(28);
  });

  it('lista vacía → 0', () => {
    expect(descuentosCompuestos([])).toBe(0);
  });
});
