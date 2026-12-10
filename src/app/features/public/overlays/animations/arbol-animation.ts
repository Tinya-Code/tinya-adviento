import { Component } from '@angular/core';

const TREE_BULBS = [
  [70, 66], [85, 72], [100, 74], [115, 72], [130, 66],
  [63, 104], [78, 110], [93, 113], [107, 113], [122, 110], [137, 104],
  [54, 146], [72, 153], [91, 157], [109, 157], [128, 153], [146, 146],
] as const;

const BULB_PALETTE = ['#f2c14e', '#ff7a7a', '#8fd3ff', '#ffffff'] as const;

/** Traced Christmas tree with twinkling lights loading animation. */
@Component({
  selector: 'app-arbol-animation',
  templateUrl: './arbol-animation.html',
})
export class ArbolAnimationComponent {
  protected readonly bulbs = TREE_BULBS.map(([x, y], i) => ({
    x,
    y,
    color: BULB_PALETTE[i % BULB_PALETTE.length],
    appearDelay: `${2.3 + i * 0.07}s`,
    twinkleDelay: `${(i % 5) * 0.3}s`,
  }));
}
