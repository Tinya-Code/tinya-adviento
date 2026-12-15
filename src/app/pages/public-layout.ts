import { Component, DestroyRef, computed, effect, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { CampaignStore } from '../core/state/campaign.store';
import { todayInLima } from '../domain/dates';
import { SNOW_DEFAULT, TEMAS } from '../domain/campaign.constants';
import { applyCampaignTheme } from '../features/public/shared/campaign-theme';
import { CampaignHeaderComponent } from '../features/public/shell/campaign-header';
import { HouseFooterComponent } from '../features/public/shell/house-footer';
import { CalendarActionsComponent } from './calendar/calendar-actions';
import { SnowComponent } from '../features/public/shell/snow';
import { GuirnaldaComponent } from '../features/public/shell/guirnalda';
import { DecorationLayerComponent } from '../features/public/shell/decoration-layer';
import { EffectsLayerComponent } from '../features/public/shell/effects-layer';
import { LoadingOverlayComponent } from '../features/public/overlays/loading-overlay';
import { ModalComponent } from '../features/public/overlays/modal';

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
    CampaignHeaderComponent,
    CalendarActionsComponent,
    HouseFooterComponent,
  ],
  templateUrl: './public-layout.html',
  styleUrl: './public-layout.css',
})
export class PublicLayoutComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly campaignStore = inject(CampaignStore);

  /** Snow config of the loaded campaign, supplied to `app-snow`. */
  readonly snowConfig = computed(
    () => this.campaignStore.config()?.nieve ?? SNOW_DEFAULT,
  );
  private readonly destroyRef = inject(DestroyRef);

  private readonly paramMap = toSignal(
    (this.route.parent ?? this.route).paramMap,
    { initialValue: (this.route.parent ?? this.route).snapshot.paramMap },
  );

  readonly slug = computed(
    () => this.paramMap().get('slug') ?? this.route.snapshot.paramMap.get('slug') ?? '',
  );

  /** Fetches through `CAMPAIGN_API`; the store keeps the result for children. */
  readonly campaign = resource({
    params: () => this.slug(),
    loader: ({ params }) => this.campaignStore.load(params),
  });

  constructor() {
    effect(() => {
      const config = this.campaignStore.config();
      if (!config) return;
      applyCampaignTheme(TEMAS[config.tema ?? 'clasico'], config.diseno, this.campaignStore.tituloDocumento());
    });

    // The page can stay open past midnight; re-resolve "today" every minute.
    const id = window.setInterval(() => this.campaignStore.setToday(todayInLima()), 60_000);
    this.destroyRef.onDestroy(() => window.clearInterval(id));
  }
}
