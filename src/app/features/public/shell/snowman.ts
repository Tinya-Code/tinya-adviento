import { Component, inject, viewChild, type ElementRef } from '@angular/core';
import { EffectsService, centroDe, prefersReducedMotion } from './effects.service';

/** The five phrases `Casa.iniciar` picks at random for `#muneco`. */
const FRASES = [
  '¡Jo jo jo! ❄️',
  '¡Qué frío! 🥶',
  '¿Tienes una zanahoria? 🥕',
  '¡Feliz Navidad! 🎄',
  '¡No me derritas! ☃️',
] as const;

/**
 * SnowmanComponent (port of `doc/calendario-adviento-v2.html` lines 176-187 and
 * the `#muneco` branch of `Casa.iniciar`): tapping it — or pressing Enter/Space —
 * makes the hat jump, throws snow confetti and greets with one of the phrases.
 * Inert under `prefers-reduced-motion`.
 */
@Component({
  selector: 'app-snowman',
  templateUrl: './snowman.html',
  styleUrl: './snowman.css',
  host: {
    class: 'overflow-visible cursor-pointer sm:left-[22%]',
    role: 'button',
    tabindex: '0',
    'aria-label': 'Muñeco de nieve',
    '(click)': 'tocar($event)',
    '(keydown)': 'tecla($event)',
  },
})
export class SnowmanComponent {
  private readonly effects = inject(EffectsService);
  private readonly gorro = viewChild.required<ElementRef<SVGGElement>>('gorro');

  /** Port of the `#muneco` branch of `Casa.iniciar`. */
  protected tocar(event: Event): void {
    const { x, y } = centroDe(event.currentTarget as Element | null);

    if (!prefersReducedMotion()) {
      this.gorro().nativeElement.animate?.(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-16px)' },
          { transform: 'translateY(0)' },
        ],
        { duration: 500 },
      );
    }

    this.effects.confeti(x, y, ['❄️'], 12);
    this.effects.aviso(FRASES[Math.floor(Math.random() * FRASES.length)], x, y - 60);
  }

  protected tecla(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.tocar(event);
  }
}
