import { Component } from '@angular/core';
import { ClassicGrid } from './classic-grid';

/**
 * Calendar view. Picks the grid strategy from `config.diseno.tipo`; Fase 2
 * adds one `@case` per strategy (mosaico, arbol, rompecabezas, tetris, mapa).
 * Until then every strategy renders the classic grid, exactly like the
 * prototype's `DISENOS[tipo] || DISENOS.clasico` fallback.
 */
@Component({
  selector: 'app-calendar-board',
  imports: [ClassicGrid],
  templateUrl: './calendar-board.html',
})
export class CalendarBoard {}
