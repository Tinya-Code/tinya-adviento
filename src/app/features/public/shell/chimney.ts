import { Component } from '@angular/core';

/**
 * ChimneyComponent (port of `doc/calendario-adviento-v2.html` lines 137-145): brick stack
 * with wick, flame and three staggered smoke puffs. Presentational only — it
 * captures no pointer events.
 */
@Component({
  selector: 'app-chimney',
  templateUrl: './chimney.html',
  styleUrl: './chimney.css',
  host: { 'aria-label': 'Chimenea' },
})
export class ChimneyComponent {}
