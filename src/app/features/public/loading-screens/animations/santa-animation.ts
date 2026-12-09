import { Component, input } from '@angular/core';

/** Santa loading animation pinned to the right edge with speech balloon. */
@Component({
  selector: 'app-santa-animation',
  template: `
    <div
      class="pointer-events-none absolute right-0 bottom-0 w-[min(80vw,40vh,320px)] md:bottom-[6vh] md:w-[min(34vw,66vh,430px)]"
    >
      <div
        class="absolute top-[2%] left-[-4%] z-1 origin-bottom-right rounded-3xl bg-white px-5 py-3 font-navidad text-2xl font-bold whitespace-nowrap text-red-700 shadow-xl md:text-4xl"
        [hidden]="!globo()"
      >
        {{ globo() }}
      </div>
      <svg class="w-full overflow-visible" viewBox="0 0 300 360" aria-hidden="true">
        <g class="origin-[150px_180px] animate-asoma" style="transform:translate(28%,4%) rotate(-14deg)">
          <path d="M66 372 C66 255 98 200 160 200 S262 255 262 372 Z" fill="#c1202b" />
          <path d="M148 235 H174 V372 H148 Z" fill="#fff" />
          <path d="M69 318 H259 V346 H69 Z" fill="#24160f" />
          <rect
            x="142"
            y="313"
            width="38"
            height="38"
            rx="5"
            fill="none"
            stroke="#f2c14e"
            stroke-width="8"
          />
          <g class="origin-[105px_255px] animate-mano">
            <path
              d="M110 258 Q52 248 43 180"
              fill="none"
              stroke="#c1202b"
              stroke-width="46"
              stroke-linecap="round"
            />
            <circle cx="40" cy="146" r="25" fill="#1f6b45" />
            <path d="M52 158 L67 138" stroke="#1f6b45" stroke-width="17" stroke-linecap="round" />
            <path d="M31 175 L56 171" stroke="#fff" stroke-width="22" stroke-linecap="round" />
          </g>
          <circle cx="160" cy="138" r="55" fill="#f6c7a5" />
          <g fill="#fff">
            <path d="M103 135 C88 205 125 262 162 265 C200 262 232 205 217 135 C205 180 180 160 160 165 C140 160 115 180 103 135 Z" />
            <circle cx="112" cy="192" r="17" />
            <circle cx="130" cy="232" r="20" />
            <circle cx="162" cy="247" r="22" />
            <circle cx="193" cy="232" r="20" />
            <circle cx="209" cy="192" r="17" />
          </g>
          <ellipse cx="160" cy="184" rx="14" ry="11" fill="#7a2020" />
          <g fill="#fff" stroke="#dde3ea" stroke-width="2">
            <path d="M160 163 C142 150 118 168 112 183 C132 190 152 182 160 170 Z" />
            <path d="M160 163 C178 150 202 168 208 183 C188 190 168 182 160 170 Z" />
          </g>
          <circle cx="127" cy="150" r="10" fill="#f09a8c" opacity="0.7" />
          <circle cx="193" cy="150" r="10" fill="#f09a8c" opacity="0.7" />
          <circle cx="160" cy="153" r="13" fill="#e8877a" />
          <g fill="none" stroke="#2b1d14" stroke-width="5" stroke-linecap="round">
            <path d="M131 136 Q140 126 149 136" />
            <path d="M171 136 Q180 126 189 136" />
          </g>
          <g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round">
            <path d="M126 123 Q139 112 151 121" />
            <path d="M169 121 Q181 112 194 123" />
          </g>
          <path d="M104 105 C108 45 170 22 214 52 C242 71 256 100 260 136 C238 108 226 100 216 108 Z" fill="#c1202b" />
          <rect x="98" y="88" width="126" height="28" rx="14" fill="#fff" />
          <circle cx="258" cy="140" r="18" fill="#fff" />
        </g>
      </svg>
    </div>
  `,
})
export class SantaAnimationComponent {
  readonly globo = input('');
}
