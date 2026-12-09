import { Component, DestroyRef, computed, effect, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { CampaignStore } from '../../core/state/campaign.store';
import { todayInLima } from '../../domain/dates';
import { applyCampaignTheme } from './shared/campaign-theme';
import { CampaignHeader } from './shell/campaign-header';
import { HouseFooter } from './shell/house-footer';
import { CalendarActionsComponent } from './calendar-shell/calendar-actions/calendar-actions';
import { Snow } from './shell/snow';
import { Guirnalda } from './shell/guirnalda';
import { DecorationLayerComponent } from './calendar-shell/atmosphere/decoration-layer';
import { EffectsLayer } from './shell/effects-layer';
import { LoadingOverlayComponent } from './loading-screens/loading-overlay/loading-overlay';
import { ModalComponent } from './shell/modal';

/**
 * Layout of every public campaign route (`/c/:slug/**`): snow, header, nav,
 * routed view and footer. It loads the campaign once per slug and keeps the
 * runtime theme (`--fondo1`, `--radio`, document title) in sync with it.
 */
@Component({
  selector: 'app-public-layout',
  imports: [
    RouterOutlet,
    Snow,
    Guirnalda,
    DecorationLayerComponent,
    EffectsLayer,
    LoadingOverlayComponent,
    ModalComponent,
    CampaignHeader,
    CalendarActionsComponent,
    HouseFooter,
  ],
  templateUrl: './public-layout.html',
  styleUrl: './public-layout.css',
})
export class PublicLayout {
  private readonly route = inject(ActivatedRoute);
  private readonly campaignStore = inject(CampaignStore);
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
      applyCampaignTheme(config, this.campaignStore.tituloDocumento());
    });

    // The page can stay open past midnight; re-resolve "today" every minute.
    const id = window.setInterval(() => this.campaignStore.setToday(todayInLima()), 60_000);
    this.destroyRef.onDestroy(() => window.clearInterval(id));
  }
}
