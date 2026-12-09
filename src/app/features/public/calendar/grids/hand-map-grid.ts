import { Component, computed, inject, output } from '@angular/core';
import { CalendarStore } from '../../../../core/state/calendar.store';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { cellColor, openOrder } from '../../../../domain/campaign-rules';
import { ShapeCell } from '../shape-cell';

/** Mapa strategy (`diseno.tipo: 'mapa'`): groups from `diseno.mapa` letters,
 * completing with 2x2 blocks when there are fewer pieces than days. */
@Component({
  selector: 'app-hand-map-grid',
  imports: [ShapeCell],
  templateUrl: './hand-map-grid.html',
})
export class HandMapGrid {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  readonly abrir = output<number>();

  readonly piezas = computed(() => {
    const config = this.campaign.config();
    if (!config) return [];
    const dias = openOrder(config);
    const filas = config.diseno.mapa.filter(Boolean);
    const grupos: Record<string, [number, number][]> = {};
    filas.forEach((txt, f) => {
      for (const [c, ch] of [...txt].entries()) {
        if (ch !== '.' && ch !== ' ') {
          (grupos[ch] ??= []).push([f, c]);
        }
      }
    });
    const piezas = Object.values(grupos);
    const ancho = Math.max(4, ...filas.map((f) => f.length));
    const por = Math.floor(ancho / 2);
    let k = 0;
    while (piezas.length < dias.length) {
      const f = filas.length + Math.floor(k / por) * 2;
      const c = (k % por) * 2;
      piezas.push([
        [f, c],
        [f, c + 1],
        [f + 1, c],
        [f + 1, c + 1],
      ]);
      k++;
    }
    return piezas.slice(0, dias.length).map((celdas, i) => {
      const filas = celdas.map(([f]) => f);
      const cols = celdas.map(([, c]) => c);
      const f0 = Math.min(...filas);
      const c0 = Math.min(...cols);
      const alto = Math.max(...filas) - f0 + 1;
      const ancho = Math.max(...cols) - c0 + 1;
      const normalizadas = celdas.map(([f, c]) => [f - f0, c - c0]);
      return {
        celdas: normalizadas,
        dia: dias[i],
        color: cellColor(i),
        alto,
        ancho,
        f0,
        c0,
        gridArea: `${f0 + 1} / ${c0 + 1} / span ${alto} / span ${ancho}`,
      };
    });
  });

  readonly separacion = computed(() => {
    const config = this.campaign.config();
    return config ? config.diseno.separacion : 12;
  });

  estado(dia: number) {
    return this.calendar.estado(dia);
  }

  esHoy(dia: number) {
    return this.calendar.esHoy(dia);
  }

  glifo(dia: number) {
    return this.calendar.glifo(dia);
  }
}
