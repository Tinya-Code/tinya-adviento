import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Animación de carga «avion». El SVG viene tal cual del HTML original. */
@Component({
  selector: 'app-anim-avion', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 200 200">
    <path id="ruta" d="M20 120 C20 30 120 30 140 90 S60 170 50 120 S120 40 180 80 S160 180 100 165 S20 160 20 120" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="5 8"/>
    <g>
      <path d="M28 0 L-22 -18 L-10 0 Z" fill="#fff"/>
      <path d="M28 0 L-22 18 L-10 0 Z" fill="#cfd9e6"/>
      <animateMotion dur="4s" repeatCount="indefinite" rotate="auto"><mpath href="#ruta"/></animateMotion>
    </g>
  </svg>`,
})
export class PlaneAnimComponent {
}
