import { AfterViewInit, Component, DestroyRef, ElementRef, inject, ViewChild } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';

interface Flake {
  x: number;
  y: number;
  r: number;
  f: number;
}

/**
 * Snow canvas (port of `Nieve`). Reads only `config.nieve` and respects
 * `prefers-reduced-motion`, which also disables it at the CSS level.
 */
@Component({
  selector: 'app-snow',
  template: `<canvas #canvas class="pointer-events-none fixed inset-0 z-5" aria-hidden="true"></canvas>`,
})
export class Snow implements AfterViewInit {
  private readonly campaign = inject(CampaignStore);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('canvas', { static: true })
  private canvas!: ElementRef<HTMLCanvasElement>;

  private context: CanvasRenderingContext2D | null = null;
  private flakes: Flake[] = [];
  private frame = 0;

  ngAfterViewInit(): void {
    const canvas = this.canvas.nativeElement;
    this.context = canvas.getContext('2d');
    if (!this.context) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(this.frame);
    });

    if (!reduced) this.frame = requestAnimationFrame(() => this.tick(canvas));
  }

  private tick(canvas: HTMLCanvasElement): void {
    const context = this.context;
    const snow = this.campaign.config()?.nieve;
    if (!context || !snow) return;

    const total = snow.activa ? snow.cantidad : 0;
    while (this.flakes.length < total) {
      this.flakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 0.4 + Math.random(),
        f: Math.random() * 6,
      });
    }
    this.flakes.length = total;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = snow.color;
    for (const flake of this.flakes) {
      flake.f += 0.01;
      flake.y += snow.velocidad * (0.4 + flake.r * 0.7);
      flake.x += Math.sin(flake.f) * 0.4 + snow.viento * flake.r;
      if (flake.y > canvas.height + 8) {
        flake.y = -8;
        flake.x = Math.random() * canvas.width;
      }
      flake.x = (flake.x + canvas.width) % canvas.width;
      context.globalAlpha = Math.min(1, 0.35 + flake.r * 0.45);
      context.beginPath();
      context.arc(flake.x, flake.y, flake.r * snow.tamano, 0, 7);
      context.fill();
    }

    this.frame = requestAnimationFrame(() => this.tick(canvas));
  }
}
