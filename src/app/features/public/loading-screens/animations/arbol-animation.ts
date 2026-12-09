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
  template: `
    <svg class="nombre size-full overflow-visible" role="img" viewBox="0 0 200 200" aria-hidden="true">
      <ellipse class="animate-subir" cx="100" cy="196" rx="86" ry="10" fill="#fff" fill-opacity="0.85" />
      <rect class="animate-subir" x="90" y="168" width="20" height="28" rx="3" fill="#7a4b27" />
      <g stroke="#a8e6bf" stroke-width="3" stroke-linejoin="round">
        <path class="animate-pino" style="animation-delay:0.2s" d="M100 88 L166 172 H34 Z" fill="#1f6b45" />
        <path class="animate-pino" style="animation-delay:0.9s" d="M100 52 L152 124 H48 Z" fill="#27794c" />
        <path class="animate-pino" style="animation-delay:1.6s" d="M100 22 L140 80 H60 Z" fill="#2f8f5b" />
      </g>
      <g class="fill-none stroke-acento [stroke-dasharray:500] [stroke-width:2.5]">
        <path class="animate-trazar" style="animation-duration:0.8s;animation-delay:2s" d="M70 66 Q100 82 130 66" />
        <path class="animate-trazar" style="animation-duration:0.8s;animation-delay:2.2s" d="M63 104 Q100 122 137 104" />
        <path class="animate-trazar" style="animation-duration:0.8s;animation-delay:2.4s" d="M54 146 Q100 168 146 146" />
      </g>
      <g class="bulbos">
        @for (b of bulbs; track $index) {
          <g
            class="animate-bola origin-center [transform-box:fill-box]"
            [style.animation-delay]="b.appearDelay"
          >
            <circle
              [attr.cx]="b.x"
              [attr.cy]="b.y"
              r="3.6"
              [attr.fill]="b.color"
              class="animate-luz"
              [style.animation-delay]="b.twinkleDelay"
            />
          </g>
        }
      </g>
    </svg>
  `,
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
