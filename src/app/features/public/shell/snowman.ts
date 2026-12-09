import { Component, inject } from '@angular/core';
import { EffectsService } from './effects.service';

/**
 * Snowman (port of `doc/calendario-adviento-v2.html` lines 176-187): clickable
 * SVG figure. Clicking emits ❄️ confetti and one of five `aviso` phrases
 * through `EffectsService`.
 */
@Component({
  selector: 'app-snowman',
  templateUrl: './snowman.html',
  styleUrl: './snowman.css',
  host: {
    class: 'cursor-pointer overflow-visible sm:left-[22%]',
    role: 'img',
    'aria-label': 'Muñeco de nieve',
  },
})
export class Snowman {
  private readonly effects = inject(EffectsService);

  readonly phrases = [
    '¡Jo jo jo! ❄️',
    '¡Qué frío! 🥶',
    '¿Tienes una zanahoria? 🥕',
    '¡Feliz Navidad! 🎄',
    '¡No me derritas! ☃️',
  ];

  onClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const phrase =
      this.phrases[Math.floor(Math.random() * this.phrases.length)];
    this.effects.confeti(x, y, ['❄️'], 12);
    this.effects.aviso(phrase, x, Math.max(y - 60, 90));
  }
}
