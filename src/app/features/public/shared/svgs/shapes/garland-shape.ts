import { Component, inject, input } from '@angular/core';
import { EffectsService } from '../../../services/effects.service';

interface BulbPoint {
  x: number;
  y: number;
  color: string;
  delay: string;
}

/**
 * Top hanging light garland (one per side). Receives the shared garland path,
 * its bulb points, the effects service (fiesta mode), and the loop side.
 */
@Component({
  selector: 'app-garland-shape',
  templateUrl: './garland-shape.html',
})
export class GarlandShapeComponent {
  readonly effects = inject(EffectsService);
  readonly garlandPath = input.required<string>();
  readonly garlandBulbs = input.required<BulbPoint[]>();
  readonly side = input.required<string>();
}
