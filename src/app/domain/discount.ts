/**
 * Discount formulas for the coupon calculator (PLANIFICACION-CUPONES §6).
 *
 * Pure functions: no rounding inside — round only at display time.
 * Invalid inputs produce the natural NaN / Infinity (no throws), except
 * `descuentoMaximo` which clamps at 0.
 */

export function precioFinal(precio: number, descuentoPct: number): number {
  return precio * (1 - descuentoPct / 100);
}

export function ahorro(precio: number, final: number): number {
  return precio - final;
}

export function pctDescuento(precio: number, final: number): number {
  return ((precio - final) / precio) * 100;
}

export function precioNormal(final: number, descuentoPct: number): number {
  return final / (1 - descuentoPct / 100);
}

export function promoNxM(lleva: number, paga: number): number {
  return ((lleva - paga) / lleva) * 100;
}

export function margen(final: number, costo: number): number {
  return ((final - costo) / final) * 100;
}

export function descuentoMaximo(precio: number, costo: number): number {
  return Math.max(0, ((precio - costo) / precio) * 100);
}

export function descuentosCompuestos(descuentosPct: number[]): number {
  let compuesto = 1;
  for (const d of descuentosPct) compuesto *= 1 - d / 100;
  return (1 - compuesto) * 100;
}
