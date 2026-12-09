import { ChangeDetectionStrategy, Component, ElementRef, NgZone, afterNextRender, inject, input, viewChild } from '@angular/core';
import { InteractionService } from '../interactions/interaction.service';

export interface SnowConfig { active: boolean; count: number; color: string; speed: number; wind: number; size: number; }

@Component({
  selector: 'app-snow', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #c class="pointer-events-none fixed inset-0 z-5" aria-hidden="true"></canvas>`,
})
export class SnowComponent {
  config = input.required<SnowConfig>();
  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('c');
  private fx = inject(InteractionService); private zone = inject(NgZone);

  constructor() {
    afterNextRender(() => {
      const c = this.canvas().nativeElement, x = c.getContext('2d')!, flakes: { x: number; y: number; r: number; f: number }[] = [];
      const fit = () => { c.width = innerWidth; c.height = innerHeight; }; addEventListener('resize', fit); fit();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const tick = () => {
        const n = this.config(), total = n.active ? n.count + this.fx.snowBoost() : 0;
        while (flakes.length < total) flakes.push({ x: Math.random() * c.width, y: Math.random() * c.height, r: .4 + Math.random(), f: Math.random() * 6 });
        flakes.length = total; x.clearRect(0, 0, c.width, c.height); x.fillStyle = n.color;
        for (const p of flakes) {
          p.f += .01; p.y += n.speed * (.4 + p.r * .7); p.x += Math.sin(p.f) * .4 + n.wind * p.r;
          if (p.y > c.height + 8) { p.y = -8; p.x = Math.random() * c.width; }
          p.x = (p.x + c.width) % c.width; x.globalAlpha = Math.min(1, .35 + p.r * .45);
          x.beginPath(); x.arc(p.x, p.y, p.r * n.size, 0, 7); x.fill();
        }
        requestAnimationFrame(tick);
      };
      this.zone.runOutsideAngular(() => requestAnimationFrame(tick));
    });
  }
}
