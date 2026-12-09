import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Animación de carga «regalo». El SVG viene tal cual del HTML original. */
@Component({
  selector: 'app-anim-regalo', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 200 200">
    <ellipse cx="100" cy="186" rx="64" ry="8" fill="#000" fill-opacity=".3"/>
    <g class="origin-center [transform-box:fill-box]">
      <rect class="animate-sube origin-center [transform-box:fill-box]" x="64" y="98" width="9" height="9" fill="#f2c14e"/>
      <circle class="animate-sube origin-center [transform-box:fill-box]" style="animation-delay:.3s" cx="84" cy="100" r="5" fill="#8fd3ff"/>
      <rect class="animate-sube origin-center [transform-box:fill-box]" style="animation-delay:.6s" x="96" y="98" width="8" height="8" fill="#fff"/>
      <circle class="animate-sube origin-center [transform-box:fill-box]" style="animation-delay:.15s" cx="118" cy="100" r="5" fill="#ff7a7a"/>
      <rect class="animate-sube origin-center [transform-box:fill-box]" style="animation-delay:.45s" x="128" y="98" width="9" height="9" fill="#8be8ad"/>
      <path class="animate-sube origin-center [transform-box:fill-box]" style="animation-delay:.75s" d="M100 92 L104 102 L114 103 L106 109 L109 119 L100 113 L91 119 L94 109 L86 103 L96 102Z" fill="#f2c14e"/>
    </g>
    <rect x="50" y="104" width="100" height="78" rx="4" fill="#b3202a"/>
    <rect x="92" y="104" width="16" height="78" fill="#f0d49b"/>
    <g class="animate-abre origin-bottom-left [transform-box:fill-box]">
      <rect x="42" y="80" width="116" height="28" rx="4" fill="#8f1822"/>
      <rect x="92" y="80" width="16" height="28" fill="#e8c88a"/>
      <path d="M100 80 C62 46 48 74 88 80Z M100 80 C138 46 152 74 112 80Z" fill="#f0d49b"/>
      <circle cx="100" cy="80" r="7" fill="#d9b06a"/>
    </g>
  </svg>`,
})
export class GiftAnimComponent {
}
