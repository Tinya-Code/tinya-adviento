import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Paper plane dashed-route loading animation with `<animateMotion>`. */
@Component({
  selector: 'app-avion-animation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="nombre size-full overflow-visible" role="img" viewBox="0 0 200 200" aria-hidden="true">
      <path
        id="ruta"
        d="M20 120 C20 30 120 30 140 90 S60 170 50 120 S120 40 180 80 S160 180 100 165 S20 160 20 120"
        fill="none"
        stroke="#fff"
        stroke-opacity="0.5"
        stroke-width="2"
        stroke-dasharray="5 8"
      />
      <g>
        <path d="M28 0 L-22 -18 L-10 0 Z" fill="#fff" />
        <path d="M28 0 L-22 18 L-10 0 Z" fill="#cfd9e6" />
        <animateMotion dur="4s" repeatCount="indefinite" rotate="auto">
          <mpath href="#ruta" />
        </animateMotion>
      </g>
    </svg>
  `,
})
export class AvionAnimationComponent {}
