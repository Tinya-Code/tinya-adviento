import { Component, input } from '@angular/core';

/** One needle of the pine branch: node position, size, rotation and colour. */
export interface PineNeedle {
  readonly cx: string;
  readonly cy: string;
  readonly rx: number;
  readonly ry: number;
  readonly transform: string;
  readonly fill: string;
}

/**
 * Port of the prototype's `rama()` (doc/calendario-adviento-v2.html:1168): a
 * quadratic branch from (0,6) to (195,120) with 9 nodes, each one sprouting two
 * mirrored needles — 18 in total, shrinking 1.6 units per node.
 */
export function pineNeedles(): PineNeedle[] {
  const needles: PineNeedle[] = [];
  for (let i = 1; i <= 9; i++) {
    const t = i / 10;
    const u = 1 - t;
    const x = 2 * u * t * 100 + t * t * 195;
    const y = u * u * 6 + 2 * u * t * 20 + t * t * 120;
    const rx = 26 - i * 1.6;
    const angle = (Math.atan2(2 * u * 14 + 2 * t * 100, 2 * u * 100 + 2 * t * 95) * 180) / Math.PI;
    for (const lado of [-1, 1]) {
      needles.push({
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        rx,
        ry: 6.5,
        transform: `rotate(${(angle + lado * 58).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)}) translate(${rx * 0.8} 0)`,
        fill: (i + (lado > 0 ? 1 : 0)) % 2 ? '#2f8f5b' : '#1f6b45',
      });
    }
  }
  return needles;
}

/** Top pine branches (one per side). */
@Component({
  selector: 'app-pine-shape',
  templateUrl: './pine-shape.html',
})
export class PineShapeComponent {
  readonly side = input.required<string>();
  readonly needles = pineNeedles();
}
