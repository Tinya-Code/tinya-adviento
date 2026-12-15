import { computed, inject, Injectable, signal } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';
import { ANIMACIONES } from '../../../domain/campaign.constants';
import type { IntroAnimation } from '../../../domain/campaign.types';

const STORAGE_KEY = 'adv:intro';

/**
 * Floor for the auto-dismiss timer. A short `intro.duracion` (or a missing
 * one) would flash the screen away before it can be read, so every timed
 * opening lasts at least this long. The manual `open()` has no timer.
 */
const MIN_DURATION_MS = 2000;

/**
 * Orchestrates the loading / welcome screens (`santa`, `galleta`, `avion`,
 * `regalo`, `arbol`).
 */
@Injectable({ providedIn: 'root' })
export class LoadingScreenService {
  private readonly campaign = inject(CampaignStore);

  readonly visible = signal<boolean>(false);

  readonly animacion = computed<IntroAnimation>(() => {
    const a = this.campaign.config()?.intro.animacion;
    return a && ANIMACIONES.includes(a) ? a : 'galleta';
  });

  readonly mensaje = computed(() => this.campaign.saludo());
  readonly globo = computed(() => this.campaign.config()?.intro.globo ?? '');

  private reloj: ReturnType<typeof setTimeout> | null = null;

  private readonly recordDay = () => {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toDateString());
    } catch {
      /* private mode or quota failure: never blocks the loading screen */
    }
  };

  /** Shows the loading screen (e.g. after customer login) with auto-dismiss timer. */
  show(): void {
    const config = this.campaign.config();
    if (config && !config.intro.activa) return;
    if (this.reloj) clearTimeout(this.reloj);
    const durationMs = Math.max((config?.intro.duracion ?? 4) * 1000, MIN_DURATION_MS);
    this.reloj = setTimeout(() => this.close(), durationMs);
    this.recordDay();
    this.visible.set(true);
  }

  /** Opens the loading screen manually without auto-closing. */
  open(): void {
    const config = this.campaign.config();
    if (!config?.intro.activa) return;
    if (this.reloj) clearTimeout(this.reloj);
    this.reloj = null;
    this.recordDay();
    this.visible.set(true);
  }

  /** Auto-show on first render when active, frequency allows, and hash is not #canje=. */
  openAuto(): void {
    const config = this.campaign.config();
    if (!config?.intro.activa) return;
    if (typeof location !== 'undefined' && location.hash.startsWith('#canje=')) return;
    if (config.intro.frecuencia === 'dia') {
      try {
        if (localStorage.getItem(STORAGE_KEY) === new Date().toDateString()) return;
      } catch {
        /* proceed: private mode should not block */
      }
    }
    this.reloj = setTimeout(
      () => this.close(),
      Math.max(config.intro.duracion * 1000, MIN_DURATION_MS),
    );
    this.visible.set(true);
  }

  close(): void {
    if (this.reloj) clearTimeout(this.reloj);
    this.reloj = null;
    this.visible.set(false);
    this.recordDay();
  }
}
