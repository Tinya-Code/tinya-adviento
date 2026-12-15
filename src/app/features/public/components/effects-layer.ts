import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject } from '@angular/core';
import { EffectsService } from '../services/effects.service';
import { SantaAnimationComponent } from '../shared/svgs/animations/santa-animation';

/**
 * Effects overlay (port of `#efectos`): `fixed inset-0 pointer-events-none`,
 * `border-0 bg-transparent`, `text-texto`, `overflow-hidden`. Renders effect
 * requests pushed by `EffectsService` (confetti particles, floating aviso
 * bubbles, Santa pass-through) and removes each one once its CSS animation
 * finishes. Inert under `prefers-reduced-motion: reduce` — the service stays
 * inert, so nothing is rendered.
 */
@Component({
  selector: 'app-effects-layer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SantaAnimationComponent],
  templateUrl: './effects-layer.html',
  styleUrl: './effects-layer.css',
  host: {
    class:
      'fixed inset-0 z-[60] m-0 size-full overflow-hidden border-0 bg-transparent p-0 text-texto pointer-events-none',
    'aria-hidden': 'true',
  },
})
export class EffectsLayerComponent {
  readonly effects = inject(EffectsService).effects;
  private readonly service = inject(EffectsService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    // Re-render whenever the service pushes or removes an effect.
    effect(() => {
      this.effects();
    });

    // No timers/animation frames are owned here (pure CSS animations). Keep the
    // destroyRef registration to honor the "release on destroy" contract and to
    // tear down anything the service registered through this injector.
    this.destroyRef.onDestroy(() => {
      /* nothing JS-owned to release beyond the service's own cleanup */
    });
  }

  /** Drop an effect once its CSS animation finished. */
  finish(id: number): void {
    this.service.remove(id);
  }

  /** Drop Santa on its own fade only, never on a child animation bubbling up. */
  finishOwn(event: Event, id: number): void {
    if (event.target === event.currentTarget) this.finish(id);
  }
}
