import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { DECOR_ITEMS, FORMAS } from './decor-shapes';
import { InteractionService } from './interaction.service';

const W = 300, wireY = (x: number) => 12 + 9 * Math.sin(x / 34) + x * .06;
const WIRE = Array.from({ length: W / 6 + 1 }, (_, i) => `${i ? 'L' : 'M'}${i * 6} ${wireY(i * 6).toFixed(1)}`).join('');
const BULBS = Array.from({ length: 13 }, (_, i) => { const x = 16 + i * 22; return { x, y: +(wireY(x) + 6).toFixed(1), c: ['#f2c14e', '#ff7a7a', '#8be8ad', '#8fd3ff'][i % 4], d: (i % 5) * .35 }; });

/** Capa de adornos clicables: ramas, muérdago, bolas, regalos, bastones, media y dos tiras de luces. */
@Component({
  selector: 'app-decor-layer', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none absolute inset-0 z-1 overflow-hidden', 'aria-hidden': 'true' },
  template: `
    @for (side of sides; track side) {
      <svg viewBox="0 0 300 64" class="pointer-events-none absolute top-7 w-[46%] overflow-visible {{ side }}">
        <path [attr.d]="wire" fill="none" stroke="#e8d9b0" stroke-opacity=".55" stroke-width="1.3" />
        @for (b of bulbs; track b.x) {
          <ellipse class="animate-luz cursor-pointer" pointer-events="auto" style="filter:drop-shadow(0 0 4px #f2c14e)"
                   [attr.cx]="b.x" [attr.cy]="b.y" rx="3.2" ry="4.6" [attr.fill]="b.c"
                   [style.animation-delay.s]="b.d" [style.animation-duration]="fx.partyMode() ? '.25s' : null"
                   (click)="party()" />
        }
      </svg>
    }
    @for (it of items(); track $index) {
      <svg class="pointer-events-auto absolute cursor-pointer overflow-visible {{ it.cls }}" [attr.viewBox]="it.vb" [innerHTML]="it.html" (click)="fx.touch(it.id, $any($event.currentTarget))"></svg>
    }`,
})
export class DecorLayerComponent {
  /** En modo Papá Noel se omiten los adornos de la esquina derecha para no tapar al personaje. */
  santa = input(false);
  fx = inject(InteractionService);
  private san = inject(DomSanitizer);
  sides = ['left-0', 'right-0 -scale-x-100']; wire = WIRE; bulbs = BULBS;
  private all = DECOR_ITEMS.map(i => { const [w, h, svg] = FORMAS[i.id]; return { ...i, vb: `0 0 ${w} ${h}`, html: this.san.bypassSecurityTrustHtml(svg) as SafeHtml }; });
  items = computed(() => this.all.filter(i => !(this.santa() && i.hideInSanta)));
  party() { this.fx.party(); this.fx.bubble('💡 ¡Modo fiesta!'); }
}
