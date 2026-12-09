import { Component, computed, signal } from '@angular/core';
import {
  ahorro,
  precioFinal,
  precioNormal,
  pctDescuento,
  promoNxM,
  margen,
  descuentoMaximo,
} from '../../../domain/discount';

type Modo = 'final' | 'pct' | 'original' | 'nxm';

const sol = (n: number) =>
  `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const pc = (n: number) => `${Math.round(n * 100) / 100}%`;

const LABELS: Record<Modo, { a: string; b: string }> = {
  final: { a: 'Precio normal (S/)', b: 'Descuento (%)' },
  pct: { a: 'Precio normal (S/)', b: 'Precio con descuento (S/)' },
  original: { a: 'Precio final (S/)', b: 'Descuento aplicado (%)' },
  nxm: { a: 'Lleva (cantidad)', b: 'Paga (cantidad)' },
};

interface Resultado {
  t: string;
  d: string[];
  /** Price the customer pays; absent when the mode has no prices (nxm). */
  p?: number;
  /** Normal price before the discount; absent when the mode has no prices. */
  n?: number;
}

@Component({
  selector: 'app-calculator',
  imports: [],
  templateUrl: './calculator.html',
})
export class CalculatorComponent {
  readonly modo = signal<Modo>('final');
  readonly a = signal('');
  readonly b = signal('');
  readonly c = signal('');

  onModoChange(event: Event): void {
    this.modo.set((event.target as HTMLSelectElement).value as Modo);
  }

  onAChange(event: Event): void {
    this.a.set((event.target as HTMLInputElement).value);
  }

  onBChange(event: Event): void {
    this.b.set((event.target as HTMLInputElement).value);
  }

  onCChange(event: Event): void {
    this.c.set((event.target as HTMLInputElement).value);
  }

  readonly labelA = computed(() => LABELS[this.modo()].a);
  readonly labelB = computed(() => LABELS[this.modo()].b);

  readonly result = computed<Resultado | null>(() => {
    const m = this.modo();
    const a = parseFloat(this.a());
    const b = parseFloat(this.b());
    const c = parseFloat(this.c());

    let r: Resultado | null = null;

    if (m === 'final') {
      if (!(a > 0 && b >= 0 && b <= 100)) return null;
      const f = precioFinal(a, b);
      r = {
        t: sol(f),
        d: [`Ahorras ${sol(ahorro(a, f))} (${pc(b)})`],
        p: f,
        n: a,
      };
    } else if (m === 'pct') {
      if (!(a > 0 && b >= 0 && b <= a)) return null;
      r = {
        t: `${pc(pctDescuento(a, b))} de descuento`,
        d: [`Ahorras ${sol(ahorro(a, b))}`],
        p: b,
        n: a,
      };
    } else if (m === 'original') {
      if (!(a > 0 && b >= 0 && b < 100)) return null;
      const o = precioNormal(a, b);
      r = {
        t: sol(o),
        d: ['Precio normal antes del descuento', `El cliente ahorra ${sol(o - a)}`],
        // a is the final price charged, o the normal one (final-mode convention).
        p: a,
        n: o,
      };
    } else if (m === 'nxm') {
      if (!(a > 0 && b >= 0 && b < a)) return null;
      r = {
        t: `${pc(promoNxM(a, b))} de descuento`,
        d: [`${a}x${b}: cada unidad sale a ${pc((b / a) * 100)} de su precio`],
        // No prices in this mode: costo lines are omitted (prototype `r.p != null`).
      };
    }

    if (!r) return null;

    const costo = c > 0 && isFinite(c) ? c : null;
    if (costo !== null && r.p != null && r.n != null && isFinite(r.p) && isFinite(r.n)) {
      const mMargen = margen(r.p, costo);
      const mMax = descuentoMaximo(r.n, costo);
      if (isFinite(mMargen)) {
        r.d.push(`Margen con descuento: ${pc(mMargen)}`);
      }
      if (isFinite(mMax)) {
        r.d.push(`Descuento máximo sin perder: ${pc(mMax)}`);
      }
    }

    return r;
  });
}
