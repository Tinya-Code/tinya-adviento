import {
  Component,
  inject,
  computed,
  effect,
  afterRenderEffect,
  Injectable,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CampaignStore } from '../../../core/state/campaign.store';
import { ANIMACIONES } from '../../../domain/campaign.constants';

const STORAGE_KEY = 'adv:intro';

/** Service that controls the welcome intro overlay. */
@Injectable({ providedIn: 'root' })
export class IntroService {
  private readonly campaign = inject(CampaignStore);

  readonly visible = signal<boolean>(false);

  private reloj: ReturnType<typeof setTimeout> | null = null;

  /** Records the current day in localStorage so "once per day" does not re-show. */
  private readonly recordDay = () => {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toDateString());
    } catch {
      /* private mode or quota failure: never blocks the intro */
    }
  };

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
    this.reloj = setTimeout(() => this.close(), config.intro.duracion * 1000);
    this.visible.set(true);
  }

  close(): void {
    if (this.reloj) clearTimeout(this.reloj);
    this.reloj = null;
    this.visible.set(false);
    this.recordDay();
  }
}

@Component({
  selector: 'app-intro',
  imports: [CommonModule],
  templateUrl: './intro.html',
  styleUrls: ['./intro.css'],
})
export class IntroComponent {
  readonly service = inject(IntroService);
  readonly campaign = inject(CampaignStore);

  /** Chosen animation, validated against ANIMACIONES, falling back to galleta. */
  readonly animacion = computed(() => {
    const a = this.campaign.config()?.intro.animacion;
    return a && ANIMACIONES.includes(a) ? a : 'galleta';
  });

  readonly santa = computed(() => this.animacion() === 'santa');

  /** Business name split into balanced lines for the traced SVG text. */
  readonly lineas = computed(() => this.dividir(this.campaign.config()?.negocio.nombre ?? ''));

  /** viewBox height: 20 top margin + 78 per line. */
  readonly viewBox = computed(() => `0 0 600 ${this.lineas().length * 78 + 20}`);

  constructor() {
    // Lock body scroll while the overlay is open, release on close.
    effect(() => {
      const open = this.service.visible();
      if (open) document.body.style.overflow = 'hidden';
      else document.body.style.overflow = '';
    });

    // Focus the Saltar button without scrolling whenever the overlay opens.
    afterRenderEffect(() => {
      if (this.service.visible()) {
        const boton = document.querySelector<HTMLElement>('.saltar');
        boton?.focus({ preventScroll: true });
      }
    });
  }

  /** Balanced two-line split for long names; single line otherwise. */
  private dividir(nombre: string): string[] {
    const p = nombre.trim().split(/\s+/);
    if (nombre.length <= 14 || p.length < 2) return [nombre];
    const cortes = p.slice(1).map((_, i) => [
      p.slice(0, i + 1).join(' '),
      p.slice(i + 1).join(' '),
    ]);
    return cortes.sort(
      (a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length),
    )[0];
  }
}
