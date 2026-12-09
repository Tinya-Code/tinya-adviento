import { Component } from '@angular/core';

/** Gingerbread cookie waving loading animation. */
@Component({
  selector: 'app-galleta-animation',
  template: `
    <svg class="nombre size-full overflow-visible" role="img" viewBox="0 0 200 200" aria-hidden="true">
      <g class="origin-[50%_100%] animate-salta">
        <g stroke="#b9763a" stroke-width="30" stroke-linecap="round">
          <path d="M82 100 L42 112" />
          <path class="origin-[118px_100px] animate-saluda" d="M118 100 L158 88" />
          <path d="M88 135 L66 175" />
          <path d="M112 135 L134 175" />
        </g>
        <ellipse cx="100" cy="115" rx="30" ry="38" fill="#b9763a" />
        <circle cx="100" cy="55" r="34" fill="#b9763a" />
        <g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round">
          <path d="M86 65 Q100 78 114 65" />
          <path d="M45 103 l5 6 l-2 8" />
          <path d="M62 164 l9 3 l5 7" />
          <path d="M138 164 l-9 3 l-5 7" />
        </g>
        <g fill="#2b1d14">
          <circle cx="88" cy="48" r="4.5" />
          <circle cx="112" cy="48" r="4.5" />
        </g>
        <path d="M100 90 L78 80 V100 Z M100 90 L122 80 V100 Z" fill="#c62833" />
        <g fill="#fff">
          <circle cx="100" cy="110" r="5" />
          <circle cx="100" cy="128" r="5" />
        </g>
      </g>
    </svg>
  `,
})
export class GalletaAnimationComponent {}
