import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Animación de carga «arbol». El SVG viene tal cual del HTML original. */
@Component({
  selector: 'app-anim-arbol', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 200 210">
    <ellipse class="animate-subir" cx="100" cy="196" rx="86" ry="10" fill="#fff" fill-opacity=".85"/>
    <rect class="animate-subir" x="90" y="168" width="20" height="28" rx="3" fill="#7a4b27"/>
    <g stroke="#a8e6bf" stroke-width="3" stroke-linejoin="round">
      <path class="animate-pino [stroke-dasharray:700]" style="animation-delay:.2s" d="M100 88 L166 172 H34 Z" fill="#1f6b45"/>
      <path class="animate-pino [stroke-dasharray:700]" style="animation-delay:.9s" d="M100 52 L152 124 H48 Z" fill="#27794c"/>
      <path class="animate-pino [stroke-dasharray:700]" style="animation-delay:1.6s" d="M100 22 L140 80 H60 Z" fill="#2f8f5b"/>
    </g>
    <g class="fill-none stroke-acento [stroke-dasharray:500] [stroke-width:2.5]">
      <path class="animate-trazar" style="animation-duration:.8s;animation-delay:2s" d="M70 66 Q100 82 130 66"/>
      <path class="animate-trazar" style="animation-duration:.8s;animation-delay:2.2s" d="M63 104 Q100 122 137 104"/>
      <path class="animate-trazar" style="animation-duration:.8s;animation-delay:2.4s" d="M54 146 Q100 168 146 146"/>
    </g>
    @for (p of bulbs; track $index) {<g class="animate-bola origin-center [transform-box:fill-box]" [style.animation-delay.s]="2.3 + $index * .07"><circle r="3.6" class="animate-luz" [attr.cx]="p[0]" [attr.cy]="p[1]" [attr.fill]="colors[$index % 4]" [style.animation-delay.s]="($index % 5) * .3"/></g>}
    <g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:3.0s"><circle cx="92" cy="50" r="6.5" fill="#e5484d"/><circle cx="90" cy="48" r="1.8" fill="#fff" fill-opacity=".7"/></g><g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:3.1s"><circle cx="78" cy="104" r="6.5" fill="#4aa8ff"/><circle cx="76" cy="102" r="1.8" fill="#fff" fill-opacity=".7"/></g><g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:3.2s"><circle cx="118" cy="98" r="6.5" fill="#f2c14e"/><circle cx="116" cy="96" r="1.8" fill="#fff" fill-opacity=".7"/></g><g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:3.3s"><circle cx="66" cy="152" r="6.5" fill="#e5484d"/><circle cx="64" cy="150" r="1.8" fill="#fff" fill-opacity=".7"/></g><g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:3.4s"><circle cx="112" cy="146" r="6.5" fill="#fff"/><circle cx="110" cy="144" r="1.8" fill="#fff" fill-opacity=".7"/></g><g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:3.5s"><circle cx="92" cy="138" r="6.5" fill="#4aa8ff"/><circle cx="90" cy="136" r="1.8" fill="#fff" fill-opacity=".7"/></g><g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:3.6s"><circle cx="138" cy="160" r="6.5" fill="#f2c14e"/><circle cx="136" cy="158" r="1.8" fill="#fff" fill-opacity=".7"/></g>
    <g class="origin-center animate-globo [transform-box:fill-box]" style="animation-delay:3.8s">
      <circle class="animate-luz" cx="100" cy="21" r="20" fill="#f2c14e" fill-opacity=".4"/>
      <path d="M100 3 L106 16 L121 17 L110 27 L113 41 L100 33 L87 41 L90 27 L79 17 L94 16Z" fill="#f2c14e"/>
    </g>
    <g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:4s"><rect x="26" y="178" width="24" height="18" fill="#b3202a"/><rect x="36" y="178" width="4" height="18" fill="#f0d49b"/></g>
    <g class="origin-center animate-bola [transform-box:fill-box]" style="animation-delay:4.2s"><rect x="150" y="180" width="22" height="16" fill="#2f8f5b"/><rect x="159" y="180" width="4" height="16" fill="#d6334c"/></g>
  </svg>`,
})
export class TreeAnimComponent {
  bulbs = [[70,66],[85,72],[100,74],[115,72],[130,66],[63,104],[78,110],[93,113],[107,113],[122,110],[137,104],[54,146],[72,153],[91,157],[109,157],[128,153],[146,146]];
  colors = ['#f2c14e', '#ff7a7a', '#8fd3ff', '#fff'];
}
