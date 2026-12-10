import { Component, inject } from '@angular/core';
import { EffectsService, centroDe, prefersReducedMotion } from './effects.service';

/**
 * ChimneyComponent (port of `doc/calendario-adviento-v2.html` lines 137-145 and
 * the `#chimenea-click` branch of `Casa.iniciar`): brick stack with wick, flame
 * and three staggered smoke puffs. Tapping it — or pressing Enter/Space — lights
 * it up with smoke confetti and its message. Inert under `prefers-reduced-motion`.
 */
@Component({
  selector: 'app-chimney',
  templateUrl: './chimney.html',
  styleUrl: './chimney.css',
  host: {
    role: 'button',
    tabindex: '0',
    'aria-label': 'Chimenea',
    '(click)': 'tocar($event)',
    '(keydown)': 'tecla($event)',
  },
})
export class ChimneyComponent {
  private readonly effects = inject(EffectsService);

  /** Port of the `#chimenea-click` branch of `Casa.iniciar`. */
  protected tocar(event: Event): void {
    const { x, y } = centroDe(event.currentTarget as Element | null);

    this.effects.confeti(x, y, ['💨', '☁️', '✨'], 10);
    this.effects.aviso('🔥 ¡Se enciende la chimenea!', x, y - 30);
  }

  protected tecla(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.tocar(event);
  }
}
