import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { EffectsService } from '../shell/effects.service';
import { CandyCaneShapeComponent } from './shapes/candy-cane-shape';
import { GarlandShapeComponent } from './shapes/garland-shape';
import { GiftLeftShapeComponent } from './shapes/gift-left-shape';
import { GiftRightShapeComponent } from './shapes/gift-right-shape';
import { MistletoeShapeComponent } from './shapes/mistletoe-shape';
import { OrnamentLeftShapeComponent } from './shapes/ornament-left-shape';
import { OrnamentRightShapeComponent } from './shapes/ornament-right-shape';
import { PineShapeComponent } from './shapes/pine-shape';
import { StockingShapeComponent } from './shapes/stocking-shape';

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
 * Purely presentational: the whole layer is `pointer-events-none` and no child
 * re-enables pointer events, so ornaments and bulbs never capture a click. The
 * garland only reacts to `EffectsService.fiestaMode()`, driven by day openings.
 *
 * The inline SVGs were split into standalone shape components under
 * `features/public/effects/shapes/`.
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
}
