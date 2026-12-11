import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { EffectsService } from '../services/effects.service';
import { CandyCaneShapeComponent } from '../shared/svgs/shapes/candy-cane-shape';
import { GarlandShapeComponent } from '../shared/svgs/shapes/garland-shape';
import { GiftLeftShapeComponent } from '../shared/svgs/shapes/gift-left-shape';
import { GiftRightShapeComponent } from '../shared/svgs/shapes/gift-right-shape';
import { MistletoeShapeComponent } from '../shared/svgs/shapes/mistletoe-shape';
import { OrnamentLeftShapeComponent } from '../shared/svgs/shapes/ornament-left-shape';
import { OrnamentRightShapeComponent } from '../shared/svgs/shapes/ornament-right-shape';
import { PineShapeComponent } from '../shared/svgs/shapes/pine-shape';
import { StockingShapeComponent } from '../shared/svgs/shapes/stocking-shape';
import { SHAPE_REACTIONS, reaccionar, type ShapeId } from '../shared/svgs/shapes/shape-reaction';

const BULB_COLORS = ['#f2c14e', '#ff7a7a', '#8be8ad', '#8fd3ff'] as const;

interface BulbPoint {
  x: number;
  y: number;
  color: string;
  delay: string;
}

function buildGarlandPath(): { path: string; bulbs: BulbPoint[] } {
  const W = 300;
  const y = (x: number) => 12 + 9 * Math.sin(x / 34) + x * 0.06;
  let path = '';
  for (let x = 0; x <= W; x += 6) {
    path += `${x ? 'L' : 'M'}${x} ${y(x).toFixed(1)}`;
  }
  const bulbs: BulbPoint[] = [];
  for (let x = 16, i = 0; x < W; x += 22, i++) {
    bulbs.push({
      x,
      y: Number((y(x) + 6).toFixed(1)),
      color: BULB_COLORS[i % BULB_COLORS.length],
      delay: `${(i % 5) * 0.35}s`,
    });
  }
  return { path, bulbs };
}

const GARLAND = buildGarlandPath();

/**
 * Festive corner & top-garland SVG decoration layer (port of `Deco.capa()` in
 * `doc/calendario-adviento-v2.html`).
 *
 * The layer itself stays `pointer-events-none`; every tappable shape and every
 * garland bulb re-enables pointer events with `pointer-events-auto` and carries
 * a `data-shape`/`data-bulbo` hook, so this single delegated listener plays the
 * reaction of whichever one was tapped — the shape table lives in
 * `shape-reaction.ts`.
 *
 * Nothing here is focusable (the layer is `aria-hidden` and no child takes
 * `tabindex`), so hiding it from assistive tech stays correct: the footer
 * interactions own the keyboard path.
 *
 * The inline SVGs were split into standalone shape components under
 * `features/public/shared/svgs/shapes/`.
 */
@Component({
  selector: 'app-decoration-layer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    GarlandShapeComponent,
    PineShapeComponent,
    MistletoeShapeComponent,
    OrnamentLeftShapeComponent,
    OrnamentRightShapeComponent,
    GiftLeftShapeComponent,
    CandyCaneShapeComponent,
    GiftRightShapeComponent,
    StockingShapeComponent,
  ],
  templateUrl: './decoration-layer.html',
})
export class DecorationLayerComponent {
  readonly effects = inject(EffectsService);

  readonly santa = input(false);
  protected readonly garlandPath = GARLAND.path;
  protected readonly garlandBulbs = GARLAND.bulbs;

  /**
   * One delegated click listener for the whole layer (port of `Deco.capa`):
   * a bulb starts the party, any other tapped shape plays its reaction.
   */
  protected tocar(event: Event): void {
    const target = event.target instanceof Element ? event.target : null;

    if (target?.closest('[data-bulbo]')) {
      this.effects.fiesta();
      this.effects.aviso('💡 ¡Modo fiesta!');
      return;
    }

    const forma = target?.closest('[data-shape]') ?? null;
    const id = forma?.getAttribute('data-shape') as ShapeId | null;
    if (id && SHAPE_REACTIONS[id]) reaccionar(id, forma, this.effects);
  }
}
