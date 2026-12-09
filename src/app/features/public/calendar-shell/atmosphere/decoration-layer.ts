import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { EffectsService } from '../../shell/effects.service';

type DecoKind = 'rama' | 'muerdago' | 'bola' | 'bola2' | 'regalo' | 'regalo2' | 'baston' | 'media';

const DECO_FEEDBACK: Record<DecoKind, { msg: string; emojis: string[]; santa?: boolean }> = {
  regalo: { msg: '🎁 ¡Un regalito!', emojis: ['🎁', '⭐', '✨'], santa: true },
  regalo2: { msg: '🎁 ¡Sorpresa!', emojis: ['🎁', '💚', '✨'], santa: true },
  baston: { msg: '🍬 ¡Dulce Navidad!', emojis: ['🍬', '🍭'] },
  bola: { msg: '✨ ¡Qué brillo!', emojis: ['✨', '🔔', '⭐'] },
  bola2: { msg: '❄️ ¡Qué bonita!', emojis: ['❄️', '✨'] },
  media: { msg: '🧦 ¡Cae un dulce!', emojis: ['🍬', '🍫', '🎁'] },
  muerdago: { msg: '💋 ¡Bajo el muérdago… un beso!', emojis: ['💋', '❤️', '💕'] },
  rama: { msg: '🌲 ¡Cae nieve del pino!', emojis: ['❄️'] },
};

const BULB_COLORS = ['#f2c14e', '#ff7a7a', '#8be8ad', '#8fd3ff'] as const;

interface BulbPoint {
  x: number;
  y: number;
  color: string;
  delay: string;
}

function buildGarlandPath(): { path: string; bulbs: BulbPoint[] } {
  const W = 300;
  const y = (x: number) => 12 + 9 * Math.sin(x / 34) + x * 0.06;
  let path = '';
  for (let x = 0; x <= W; x += 6) {
    path += `${x ? 'L' : 'M'}${x} ${y(x).toFixed(1)}`;
  }
  const bulbs: BulbPoint[] = [];
  for (let x = 16, i = 0; x < W; x += 22, i++) {
    bulbs.push({
      x,
      y: Number((y(x) + 6).toFixed(1)),
      color: BULB_COLORS[i % BULB_COLORS.length],
      delay: `${(i % 5) * 0.35}s`,
    });
  }
  return { path, bulbs };
}

const GARLAND = buildGarlandPath();

/**
 * Festive corner & top-garland SVG decoration layer (port of `Deco.capa()` in
 * `doc/calendario-adviento-v2.html`). Clicking ornaments triggers `EffectsService`.
 */
@Component({
  selector: 'app-decoration-layer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pointer-events-none absolute inset-0 z-1 overflow-hidden" aria-hidden="true">
      <!-- Top-left and top-right hanging light garlands -->
      @for (side of ['left', 'right']; track side) {
        <svg
          viewBox="0 0 300 64"
          [class]="
            'pointer-events-none absolute top-7 w-[46%] overflow-visible ' +
            (side === 'left' ? 'left-0' : 'right-0 -scale-x-100')
          "
        >
          <path [attr.d]="garlandPath" fill="none" stroke="#e8d9b0" stroke-opacity="0.55" stroke-width="1.3" />
          @for (b of garlandBulbs; track b.x) {
            <ellipse
              [attr.cx]="b.x"
              [attr.cy]="b.y"
              rx="3.2"
              ry="4.6"
              [attr.fill]="b.color"
              class="animate-luz pointer-events-auto cursor-pointer"
              [style.animation-delay]="b.delay"
              [style.animation-duration]="effects.fiestaMode() ? '0.25s' : null"
              style="filter: drop-shadow(0 0 4px #f2c14e)"
              (click)="onBulbClick($event)"
            />
          }
        </svg>

        <!-- Top pine branches -->
        <svg
          viewBox="0 0 200 140"
          [class]="
            'pointer-events-auto absolute top-[-1%] w-[clamp(110px,19vw,250px)] cursor-pointer overflow-visible ' +
            (side === 'left' ? 'left-[-1%]' : 'right-[-1%] -scale-x-100')
          "
          (click)="onDecoClick('rama', $event)"
        >
          <path d="M0 6Q100 20 195 120" stroke="#2b6b45" stroke-width="3" fill="none" />
          <ellipse cx="45" cy="18" rx="24" ry="6.5" transform="rotate(68 45 18)" fill="#2f8f5b" />
          <ellipse cx="75" cy="30" rx="22" ry="6.5" transform="rotate(-48 75 30)" fill="#1f6b45" />
          <ellipse cx="105" cy="48" rx="20" ry="6.5" transform="rotate(75 105 48)" fill="#2f8f5b" />
          <ellipse cx="135" cy="70" rx="18" ry="6.5" transform="rotate(-40 135 70)" fill="#1f6b45" />
          <ellipse cx="165" cy="94" rx="15" ry="6.5" transform="rotate(80 165 94)" fill="#2f8f5b" />
        </svg>
      }

      <!-- Swaying mistletoe -->
      <svg
        viewBox="0 0 100 110"
        class="animate-mece pointer-events-auto absolute top-0 left-[17%] w-[clamp(48px,7vw,95px)] origin-top cursor-pointer overflow-visible"
        (click)="onDecoClick('muerdago', $event)"
      >
        <path d="M50 0V46" stroke="#6b4226" stroke-width="3" />
        <ellipse cx="30" cy="52" rx="24" ry="10" transform="rotate(35 30 52)" fill="#2f8f5b" />
        <ellipse cx="70" cy="52" rx="24" ry="10" transform="rotate(-35 70 52)" fill="#1f6b45" />
        <ellipse cx="27" cy="84" rx="22" ry="9" transform="rotate(-30 27 84)" fill="#1f6b45" />
        <ellipse cx="73" cy="84" rx="22" ry="9" transform="rotate(30 73 84)" fill="#2f8f5b" />
        <circle cx="50" cy="62" r="8" fill="#fff" />
        <circle cx="42" cy="73" r="7" fill="#f4f4f4" />
        <circle cx="58" cy="74" r="7" fill="#fff" />
        <path d="M50 20l-17-10v20zM50 20l17-10v20z" fill="#b3202a" />
        <circle cx="50" cy="20" r="5" fill="#8f1822" />
      </svg>

      <!-- Swaying ornaments -->
      <svg
        viewBox="0 0 60 80"
        class="animate-mece pointer-events-auto absolute top-0 left-[27%] w-[clamp(24px,3.4vw,46px)] origin-top cursor-pointer overflow-visible [animation-delay:-1s]"
        (click)="onDecoClick('bola2', $event)"
      >
        <path d="M30 0V14" stroke="#e8d9b0" stroke-width="2" />
        <rect x="25" y="12" width="10" height="8" rx="2" fill="#b98a2f" />
        <circle cx="30" cy="48" r="26" fill="#fff" />
        <path d="M6 42H54M5 54H55" stroke="#2f8f5b" stroke-width="6" />
        <circle cx="30" cy="48" r="26" fill="none" stroke="#2f8f5b" stroke-width="2" />
      </svg>

      <svg
        viewBox="0 0 60 80"
        class="animate-mece pointer-events-auto absolute top-0 right-[18%] w-[clamp(30px,4vw,56px)] origin-top cursor-pointer overflow-visible [animation-delay:-2s]"
        (click)="onDecoClick('bola', $event)"
      >
        <path d="M30 0V14" stroke="#e8d9b0" stroke-width="2" />
        <rect x="25" y="12" width="10" height="8" rx="2" fill="#b98a2f" />
        <circle cx="30" cy="48" r="26" fill="#e8b84a" />
        <path d="M6 44l8 8 8-8 8 8 8-8 8 8 8-8" fill="none" stroke="#c62833" stroke-width="4" />
      </svg>

      <!-- Bottom-left gift + candy cane -->
      <svg
        viewBox="0 0 120 120"
        class="pointer-events-auto absolute bottom-[1%] left-[1%] w-[clamp(75px,13vw,170px)] cursor-pointer overflow-visible max-sm:hidden"
        (click)="onDecoClick('regalo', $event)"
      >
        <rect x="10" y="42" width="100" height="74" rx="5" fill="#b3202a" />
        <rect x="4" y="30" width="112" height="22" rx="5" fill="#8f1822" />
        <rect x="52" y="30" width="16" height="86" fill="#e8c88a" />
        <path d="M60 30C28 2 14 22 42 28ZM60 30C92 2 106 22 78 28Z" fill="#f0d49b" />
        <circle cx="60" cy="29" r="7" fill="#e8c88a" />
      </svg>

      <svg
        viewBox="0 0 60 120"
        class="pointer-events-auto absolute bottom-[1%] left-[12%] w-[clamp(30px,5vw,64px)] -rotate-12 cursor-pointer overflow-visible max-sm:hidden"
        (click)="onDecoClick('baston', $event)"
      >
        <path d="M16 116V40a18 18 0 0 1 36 0" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" />
        <path d="M16 116V40a18 18 0 0 1 36 0" fill="none" stroke="#c62833" stroke-width="12" stroke-dasharray="9 11" />
        <path d="M16 64l-13-8v16zM16 64l13-8v16z" fill="#2f8f5b" />
        <circle cx="16" cy="64" r="3.5" fill="#1f6b45" />
      </svg>

      <!-- Bottom-right gift + stocking (hidden when Santa stands on the right) -->
      @if (!santa()) {
        <svg
          viewBox="0 0 120 120"
          class="pointer-events-auto absolute right-[1%] bottom-[1%] w-[clamp(75px,13vw,170px)] cursor-pointer overflow-visible max-sm:hidden"
          (click)="onDecoClick('regalo2', $event)"
        >
          <rect x="10" y="42" width="100" height="74" rx="5" fill="#2f6b45" />
          <rect x="4" y="30" width="112" height="22" rx="5" fill="#1f4f33" />
          <rect x="52" y="30" width="16" height="86" fill="#d6334c" />
          <path d="M60 30C28 2 14 22 42 28ZM60 30C92 2 106 22 78 28Z" fill="#e5586c" />
          <circle cx="60" cy="29" r="7" fill="#d6334c" />
        </svg>

        <svg
          viewBox="0 0 70 110"
          class="pointer-events-auto absolute right-[13%] bottom-[1%] w-[clamp(36px,5.5vw,72px)] cursor-pointer overflow-visible max-sm:hidden"
          (click)="onDecoClick('media', $event)"
        >
          <path d="M16 8H46V58C46 70 66 74 66 92C66 106 50 108 38 104C20 98 10 84 16 60Z" fill="#c1202b" />
          <rect x="12" y="4" width="38" height="14" rx="5" fill="#fff" />
          <path d="M48 88C58 92 62 100 52 104C44 104 40 96 48 88Z" fill="#2f8f5b" />
        </svg>
      }
    </div>
  `,
})
export class DecorationLayerComponent {
  readonly effects = inject(EffectsService);

  readonly santa = input(false);
  protected readonly garlandPath = GARLAND.path;
  protected readonly garlandBulbs = GARLAND.bulbs;

  onBulbClick(event: MouseEvent): void {
    event.stopPropagation();
    this.effects.fiesta();
    this.effects.aviso('💡 ¡Modo fiesta!');
  }

  onDecoClick(kind: DecoKind, event: MouseEvent): void {
    event.stopPropagation();
    const el = event.currentTarget as Element;
    const rect = el.getBoundingClientRect();
    const fb = DECO_FEEDBACK[kind];
    el.animate?.(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(-12deg) scale(1.12)' },
        { transform: 'rotate(10deg) scale(1.06)' },
        { transform: 'rotate(0)' },
      ],
      { duration: 500 },
    );
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    this.effects.confeti(cx, cy, fb.emojis, 16);
    if (fb.santa) {
      this.effects.santa(cx, cy);
    }
    this.effects.aviso(fb.msg, cx, rect.top - 6);
  }
}
