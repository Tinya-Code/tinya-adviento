import { Component, effect, inject, signal } from '@angular/core';
import { EffectsService } from './effects.service';

/**
 * Guirnalda: the colored lights strand (port of `#guirnalda`).
 * `h-7`, staggered twinkle delays, drop-shadow glow, `aria-hidden`.
 * Listens to `EffectsService.fiesta()` to twinkle faster during a fiesta burst.
 */
@Component({
  selector: 'app-guirnalda',
  templateUrl: './guirnalda.html',
  styleUrl: './guirnalda.css',
  host: {
    class: 'flex h-7 justify-around overflow-hidden border-t-2 border-black/50',
    'aria-hidden': 'true',
  },
})
export class Guirnalda {
  private readonly service = inject(EffectsService);
  readonly fast = signal(false);

  readonly lights = Array.from({ length: 28 }, (_, i) => i);

  constructor() {
    effect(() => {
      this.fast.set(this.service.fiestaMode());
    });
  }

  luzClass(i: number): string {
    return `guirnalda-luz luz-${i % 4}`;
  }

  /** Click a bulb: fiesta burst + `¡Modo fiesta!` aviso through EffectsService. */
  onClick(event: MouseEvent): void {
    this.service.fiesta();
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    this.service.aviso('💡 ¡Modo fiesta!', x, Math.max(y - 6, 90));
  }
}
