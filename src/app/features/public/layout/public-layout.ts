import { Component, DestroyRef, computed, effect, inject, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';
import { LoadingScreenService } from '../services/loading-screen.service';
import { todayInLima } from '../../../domain/dates';
import { SNOW_DEFAULT, TEMAS } from '../../../domain/campaign.constants';
import { applyCampaignTheme } from '../shared/campaign-theme';
import { CalendarActionsComponent } from './components/calendar-actions';
import { SnowComponent } from '../components/snow';
import { GuirnaldaComponent } from '../components/guirnalda';
import { DecorationLayerComponent } from '../components/decoration-layer';
import { EffectsLayerComponent } from '../components/effects-layer';
import { TinyaCreditSignComponent } from '../components/tinya-credit-sign';
import { LoadingOverlayComponent } from '../overlays/loading-overlay';
import { ModalComponent } from '../overlays/modal';

/**
 * Layout of every public campaign route (`/c/:slug/**`): snow, header, nav,
 * routed view and footer. It loads the campaign once per slug and keeps the
 * runtime theme (`--fondo1`, `--radio`, document title) in sync with it.
 */
@Component({
  selector: 'app-public-layout',
  imports: [
    RouterOutlet,
    SnowComponent,
    GuirnaldaComponent,
    DecorationLayerComponent,
    EffectsLayerComponent,
    LoadingOverlayComponent,
    ModalComponent,
    CalendarActionsComponent,
    TinyaCreditSignComponent,
  ],
  templateUrl: './public-layout.html',
  styleUrl: './public-layout.css',
})
export class PublicLayoutComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly campaignStore = inject(CampaignStore);
  readonly calendarStore = inject(CalendarStore);
  private readonly loadingScreen = inject(LoadingScreenService);

  /** Frontend-configured snow settings (never driven by the API). */
  readonly snowConfig = signal(SNOW_DEFAULT).asReadonly();
  private readonly destroyRef = inject(DestroyRef);

  private readonly paramMap = toSignal(
    (this.route.parent ?? this.route).paramMap,
    { initialValue: (this.route.parent ?? this.route).snapshot.paramMap },
  );

  readonly slug = computed(
    () => this.paramMap().get('slug') ?? this.route.snapshot.paramMap.get('slug') ?? '',
  );

  /** Reuses the guard-loaded campaign for the same slug; fetches otherwise. */
  readonly campaign = resource({
    params: () => this.slug(),
    loader: async ({ params }) => {
      if (!params) return this.campaignStore.load(params);
      const existing = this.campaignStore.campaign();
      if (existing && existing.slug === params) return existing;
      return this.campaignStore.load(params);
    },
  });

  isImageLogo(logo?: string): boolean {
    return Boolean(logo && /^(https?:\/\/|\/|data:image\/)/i.test(logo.trim()));
  }

  constructor() {
    const nav = this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation();
    const navState = nav?.extras?.state as { showIntro?: boolean } | undefined;
    if (navState?.showIntro) {
      this.loadingScreen.show();
    }

    effect(() => {
      const config = this.campaignStore.config();
      if (!config) return;
      applyCampaignTheme(
        TEMAS[config.tema ?? 'clasico'] ?? TEMAS['clasico'],
        config.diseno,
        this.campaignStore.tituloDocumento(),
      );
    });

    // The page can stay open past midnight; re-resolve "today" every minute.
    const id = window.setInterval(() => this.campaignStore.setToday(todayInLima()), 60_000);
    this.destroyRef.onDestroy(() => window.clearInterval(id));
  }
}
