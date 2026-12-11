import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { DayType } from '../../../domain/campaign.types';

/**
 * A single effect request pushed by `EffectsService` and rendered by
 * `EffectsLayerComponent`. Each request owns its own lifetime: the layer
 * removes it once its CSS animation finishes and the service never mutates
 * requests in place (copy-on-write).
 */
export interface EffectRequest {
  readonly id: number;
  readonly kind: 'confeti' | 'aviso' | 'fiesta' | 'santa';
  /** Emitted particles (confeti only). */
  readonly emojis?: readonly string[];
  /** Bubble text (aviso only). */
  readonly texto?: string;
  /** Particle count (confeti only). */
  readonly n?: number;
  /** Center of the effect (confeti and aviso). Santa has a fixed screen position. */
  readonly x?: number;
  readonly y?: number;
  /** Per-particle trajectory end offset (confeti only). */
  readonly dx?: number;
  readonly dy?: number;
}

const REDUCED_MEDIA = '(prefers-reduced-motion: reduce)';

/**
 * True when the user asked for reduced motion. Safe where `matchMedia` does not
 * exist (jsdom): there the answer is `false`, so effects stay active.
 */
export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia(REDUCED_MEDIA).matches;
  } catch {
    return false;
  }
}

/** Center of `el` in viewport coordinates, or the screen center without one. */
export function centroDe(el: Element | null): { x: number; y: number } {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/**
 * Day-opening effects (confetti, floating bubbles, Santa pass-through, fiesta
 * burst). Pushes effect requests into a signal; `EffectsLayerComponent` renders
 * them and releases timers/animation frames on destroy. Inert under
 * `prefers-reduced-motion: reduce`.
 */
@Injectable({ providedIn: 'root' })
export class EffectsService {
  private readonly destroyRef = inject(DestroyRef);

  private readonly requests = signal<EffectRequest[]>([]);
  /** Effects ready to be rendered by the layer. */
  readonly effects = this.requests.asReadonly();

  /** While true the garland twinkles faster (port of `Efectos.fiesta`). */
  private readonly fiestaActive = signal(false);
  readonly fiestaMode = this.fiestaActive.asReadonly();

  private counter = 0;
  private reduced = false;

  constructor() {
    let media: MediaQueryList | null = null;
    try {
      media = window.matchMedia(REDUCED_MEDIA);
    } catch {
      /* matchMedia unavailable (e.g. jsdom): effects stay active */
    }
    this.reduced = prefersReducedMotion();

    const onChange = () => {
      this.reduced = media?.matches ?? false;
    };
    media?.addEventListener('change', onChange);

    // Release the media listener when the service is destroyed.
    this.destroyRef.onDestroy(() => {
      media?.removeEventListener('change', onChange);
    });
  }

  /** Push requests and keep the list bounded so repeated calls never leak. */
  private push(...reqs: EffectRequest[]): void {
    this.requests.update((all) => [...all, ...reqs].slice(-200));
  }

  /**
   * Trigger the effect set for a day type. Renders something visible for every
   * `DayType`. No-op when the user prefers reduced motion.
   */
  dia(tipo: DayType): void {
    if (this.reduced) return;
    const x = window.innerWidth / 2;
    const y = window.innerHeight / 2;
    switch (tipo) {
      case 'cupon':
        this.confeti(x, y, ['🎉', '⭐', '🎁', '🔔'], 26);
        this.santa('¡Jo, jo, jo! 🎟️');
        break;
      case 'mensaje':
        this.confeti(x, y, ['❄️', '✨'], 14);
        this.aviso('💌 ¡Un mensaje para ti!', x, Math.max(y - 70, 90));
        break;
      case 'video':
        this.fiesta();
        this.confeti(x, y, ['🎬', '⭐', '✨'], 20);
        this.aviso('🎬 ¡Un video para ti!', x, Math.max(y - 70, 90));
        break;
      case 'imagen':
        this.confeti(x, y, ['🖼️', '✨'], 18);
        this.aviso('🖼️ ¡Mira esto!', x, Math.max(y - 70, 90));
        break;
      case 'enlace':
        this.fiesta();
        this.confeti(x, y, ['🔗', '⭐'], 20);
        this.aviso('🔗 ¡Hay algo más para ti!', x, Math.max(y - 70, 90));
        break;
    }
  }

  /** Emit `n` emoji particles from (x, y) with random offsets/rotations. */
  confeti(
    x: number,
    y: number,
    emojis: readonly string[] = ['🎉', '⭐', '🎁', '❄️', '✨', '🔔'],
    n = 26,
  ): void {
    if (this.reduced || n <= 0) return;
    const next: EffectRequest[] = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 80 + Math.random() * 180;
      const dx = Math.cos(a) * d;
      const dy = Math.sin(a) * d - 60;
      next.push({
        id: this.counter++,
        kind: 'confeti',
        x,
        y,
        emojis: [emojis[i % emojis.length]],
        n: 1,
        dx,
        dy,
      });
    }
    this.push(...next);
  }

  /** Show a floating aviso bubble, clamped inside the viewport like the spec. */
  aviso(texto: string, x = window.innerWidth / 2, y = 130): void {
    if (this.reduced) return;
    const left = Math.min(Math.max(x, 120), window.innerWidth - 120);
    const top = Math.max(y, 70);
    this.push({ id: this.counter++, kind: 'aviso', x: left, y: top, texto });
  }

  /** Make the garland lights twinkle faster for ~3.5s. */
  fiesta(): void {
    if (this.reduced) return;
    this.fiestaActive.set(true);
    const timer = setTimeout(() => this.fiestaActive.set(false), 3500);
    this.destroyRef.onDestroy(() => clearTimeout(timer));
  }

  /** Santa passes through from (x, y) with an optional speech bubble phrase. */
  /**
   * Santa pass-through at its fixed screen position (spec `Efectos.santa(frase)`
   * takes no coordinates).
   */
  santa(texto = '¡Jo, jo, jo!'): void {
    if (this.reduced) return;
    this.push({ id: this.counter++, kind: 'santa', texto });
  }

  /** Remove a rendered effect once its animation finished. */
  remove(id: number): void {
    this.requests.update((all) => all.filter((r) => r.id !== id));
  }
}
