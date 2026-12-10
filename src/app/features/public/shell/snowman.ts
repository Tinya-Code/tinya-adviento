import { Component } from '@angular/core';

/**
 * SnowmanComponent (port of `doc/calendario-adviento-v2.html` lines 176-187): static
 * SVG figure. Presentational only — it captures no pointer events.
 */
@Component({
  selector: 'app-snowman',
  templateUrl: './snowman.html',
  styleUrl: './snowman.css',
  host: {
    class: 'overflow-visible sm:left-[22%]',
    role: 'img',
    'aria-label': 'Muñeco de nieve',
  },
})
export class SnowmanComponent {}
