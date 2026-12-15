import { AfterViewInit, Component, DestroyRef, ElementRef, inject, input, ViewChild } from '@angular/core';
import type { SnowConfig } from '../../../domain/campaign.types';

interface Flake {
  x: number;
  y: number;
  r: number;
  f: number;
}

/**
 * SnowComponent canvas (port of `Nieve`). Renders the snow config its host
 * passes through the `nieve` input (the landing and the public layout both
 * supply their own), so the component never reads the campaign store.
 * Respects `prefers-reduced-motion`, which also disables it at the CSS level.
 */
@Component({
  selector: 'app-snow',
  templateUrl: './snow.html',
})
export class SnowComponent implements AfterViewInit {
  /** Snow config from the host; `null` renders nothing. */
  readonly nieve = input<SnowConfig | null>(null);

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
    // Schedule the next frame first: the loop must survive even when there is
    // nothing to draw yet. The campaign config arrives asynchronously, so a
    // `return` before rescheduling killed the canvas permanently (the calendar
    // never got its snow).
    this.frame = requestAnimationFrame(() => this.tick(canvas));

    const context = this.context;
    const snow = this.nieve();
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
  }
}
