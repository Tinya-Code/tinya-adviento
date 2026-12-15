import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
} from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';
import { SNOW_DEFAULT } from '../../../domain/campaign.constants';
import { LoadingScreenService } from '../services/loading-screen.service';
import { DecorationLayerComponent } from '../shell/decoration-layer';
import { SnowComponent } from '../shell/snow';
import {
  ArbolAnimationComponent,
  AvionAnimationComponent,
  GalletaAnimationComponent,
  RegaloAnimationComponent,
  SantaAnimationComponent,
} from '../shared/svgs/animations';

/**
 * Full-screen loading / welcome overlay that composes the 5 isolated
 * animations (`santa`, `galleta`, `avion`, `regalo`, `arbol`), traced
 * business name, seasonal greeting, progress bar, and skip button.
 */
@Component({
  selector: 'app-loading-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecorationLayerComponent,
    SnowComponent,
    SantaAnimationComponent,
    GalletaAnimationComponent,
    AvionAnimationComponent,
    RegaloAnimationComponent,
    ArbolAnimationComponent,
  ],
  templateUrl: './loading-overlay.html',
  styleUrls: ['./loading-overlay.css'],
})
export class LoadingOverlayComponent {
  readonly service = inject(LoadingScreenService);
  readonly campaign = inject(CampaignStore);

  readonly animacion = this.service.animacion;
  readonly santa = computed(() => this.animacion() === 'santa');

  /**
   * Snow shown on top of the overlay (its own layer sits above the loading
   * screen's z-30). Falls back to the default so the intro is never snowless
   * while the campaign config is still loading.
   */
  readonly snowConfig = computed(() => this.campaign.config()?.nieve ?? SNOW_DEFAULT);

  /** Business name split into balanced lines for the traced SVG text. */
  readonly lineas = computed(() => this.dividir(this.campaign.config()?.negocio.nombre ?? ''));

  /** viewBox height: 20 top margin + 78 per line. */
  readonly viewBox = computed(() => `0 0 600 ${this.lineas().length * 78 + 20}`);

  constructor() {
    effect(() => {
      const open = this.service.visible();
      if (open) document.body.style.overflow = 'hidden';
      else document.body.style.overflow = '';
    });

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
