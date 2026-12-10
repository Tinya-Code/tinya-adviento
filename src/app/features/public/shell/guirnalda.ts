import { Component, effect, inject, signal } from '@angular/core';
import { EffectsService } from './effects.service';

/**
 * GuirnaldaComponent: the colored lights strand (port of `#guirnalda`).
 * `h-7`, staggered twinkle delays, drop-shadow glow, `aria-hidden`.
 * Non-interactive: it only listens to `EffectsService.fiestaMode()` to twinkle
 * faster while a fiesta burst is running.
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
export class GuirnaldaComponent {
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
}
