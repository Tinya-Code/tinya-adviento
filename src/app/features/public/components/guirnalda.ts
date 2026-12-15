import { Component, effect, inject, signal } from '@angular/core';
import { EffectsService } from '../services/effects.service';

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
    const base = 'guirnalda-luz mt-0.5 h-4 w-2.5 rounded-full';
    const color =
      i % 4 === 0 ? 'bg-[#ff4d4d] shadow-[0_0_12px_3px_#ff4d4d]'
      : i % 4 === 1 ? 'bg-[#ffd23f] shadow-[0_0_12px_3px_#ffd23f]'
      : i % 4 === 2 ? 'bg-[#4dd2ff] shadow-[0_0_12px_3px_#4dd2ff]'
      : 'bg-[#5dff8f] shadow-[0_0_12px_3px_#5dff8f]';
    return `${base} ${color}`;
  }
}
