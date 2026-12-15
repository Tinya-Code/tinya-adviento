import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LucideGlobe } from '@lucide/angular';
import { EffectsService } from '../services/effects.service';
import { SHAPE_REACTIONS, reaccionar, type ShapeId } from '../shared/svgs/shapes/shape-reaction';

/**
 * Festive North Pole signpost credit for Tinya Code + bottom corner
 * decorations (`regalo`, `baston`, `regalo2`, `media`) planted in a snowbank,
 * shown on public pages (never inside the loading overlay).
 */
@Component({
  selector: 'app-tinya-credit-sign',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideGlobe],
  templateUrl: './tinya-credit-sign.html',
  host: { class: 'pointer-events-none absolute inset-x-0 bottom-0 z-3 block' },
})
export class TinyaCreditSignComponent {
  private readonly effects = inject(EffectsService);
  readonly imgMissing = signal(false);

  protected tocar(event: Event): void {
    const target = event.target instanceof Element ? event.target : null;
    const forma = target?.closest('[data-shape]') ?? null;
    const id = forma?.getAttribute('data-shape') as ShapeId | null;
    if (id && SHAPE_REACTIONS[id]) reaccionar(id, forma, this.effects);
  }
}
