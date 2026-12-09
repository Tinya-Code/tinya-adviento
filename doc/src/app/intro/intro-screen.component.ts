import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, output, signal, viewChildren } from '@angular/core';
import { IntroAnimation } from '../core/models';
import { DecorLayerComponent } from '../interactions/decor-layer.component';
import { SantaAnimComponent } from './animations/santa-anim.component';
import { CookieAnimComponent } from './animations/cookie-anim.component';
import { PlaneAnimComponent } from './animations/plane-anim.component';
import { GiftAnimComponent } from './animations/gift-anim.component';
import { TreeAnimComponent } from './animations/tree-anim.component';

/** Divide nombres largos en dos líneas equilibradas. */
const splitName = (name: string): string[] => {
  const p = name.trim().split(/\s+/); if (name.length <= 14 || p.length < 2) return [name];
  const cuts = p.slice(1).map((_, i) => [p.slice(0, i + 1).join(' '), p.slice(i + 1).join(' ')]);
  return cuts.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0];
};

/** Pantalla de carga/bienvenida. Emite (closed) al terminar el tiempo, al saltar o con Escape. */
@Component({
  selector: 'app-intro-screen', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecorLayerComponent, SantaAnimComponent, CookieAnimComponent, PlaneAnimComponent, GiftAnimComponent, TreeAnimComponent],
  host: {
    id: 'intro', role: 'dialog', 'aria-label': 'Bienvenida',
    class: "fixed inset-0 z-30 flex flex-col items-center justify-center gap-2.5 overflow-hidden bg-[radial-gradient(circle_at_50%_35%,var(--fondo1),var(--fondo2)_75%)] p-5 text-center transition-all duration-600 data-saliendo:invisible data-saliendo:opacity-0 data-santa:max-md:justify-start data-santa:max-md:pt-[7vh] data-santa:md:pr-[36vw]",
    '[attr.data-santa]': 'santa() ? "" : null', '[attr.data-saliendo]': 'leaving() ? "" : null',
    '[style.--dur]': 'duration() + "s"', '(document:keydown.escape)': 'close()',
  },
  template: `
    <app-decor-layer [santa]="santa()" />
    @if (santa()) {
      <app-anim-santa [bubble]="bubble()" />
    } @else {
      <div class="aspect-square w-[min(52vw,200px,28vh)] [&_svg]:size-full [&_svg]:overflow-visible" aria-hidden="true">
        @switch (animation()) {
          @case ('arbol') { <app-anim-arbol /> }
          @case ('regalo') { <app-anim-regalo /> }
          @case ('avion') { <app-anim-avion /> }
          @default { <app-anim-galleta /> }
        }
      </div>
    }
    <svg class="w-full max-w-[600px] shrink-0" role="img" [attr.aria-label]="businessName()" [attr.viewBox]="'0 0 600 ' + (lines().length * 78 + 20)">
      @for (l of lines(); track $index) {
        <text #t class="animate-trazar fill-acento stroke-acento font-navidad font-bold [stroke-dasharray:500] [stroke-width:1.2]"
              x="300" [attr.y]="70 + $index * 78" text-anchor="middle" font-size="72" [style.animation-delay.s]="$index * .5">{{ l }}</text>
      }
    </svg>
    <p class="max-w-[34ch] animate-subir text-[clamp(1.05rem,3.5vw,1.35rem)] font-bold">{{ message() }}</p>
    <div class="h-1.5 w-45 shrink-0 overflow-hidden rounded-full bg-white/20" aria-hidden="true"><i class="block h-full origin-left animate-cargar bg-acento"></i></div>
    <button class="btn btn-sec relative z-10 shrink-0" (click)="close()">Entrar al calendario</button>`,
})
export class IntroScreenComponent {
  businessName = input.required<string>();
  message = input('');
  duration = input(5);
  animation = input<IntroAnimation>('galleta');
  bubble = input('');
  closed = output<void>();

  leaving = signal(false);
  santa = computed(() => this.animation() === 'santa');
  lines = computed(() => splitName(this.businessName()));
  private texts = viewChildren<ElementRef<SVGTextElement>>('t');
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    afterNextRender(() => {
      this.texts().forEach(t => { const n = t.nativeElement; if (n.getComputedTextLength() > 580) { n.setAttribute('textLength', '580'); n.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } });
      this.timer = setTimeout(() => this.close(), this.duration() * 1000);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }
  close() {
    if (this.leaving()) return;
    clearTimeout(this.timer); this.leaving.set(true);
    this.timer = setTimeout(() => this.closed.emit(), 700);
  }
}
