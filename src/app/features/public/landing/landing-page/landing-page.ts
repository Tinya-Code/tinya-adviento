import { ChangeDetectionStrategy, Component, computed, effect, inject, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { dayDate, formatDayMonth } from '../../../../domain/dates';
import { applyCampaignTheme } from '../../shared/campaign-theme';
import { DecorationLayerComponent } from '../../effects/decoration-layer';
import { EffectsLayerComponent } from '../../shell/effects-layer';
import { GuirnaldaComponent } from '../../shell/guirnalda';
import { SnowComponent } from '../../shell/snow';
import { UiPillComponent } from '../../../../shared/ui/atoms';
import { UiStepCardComponent } from '../../../../shared/ui/molecules';
import { LandingHeaderComponent } from '../landing-header/landing-header';
import { LoginModalComponent } from '../login-modal/login-modal';
import { environment } from '../../../../../environments/environment';

/**
 * Clean campaign landing page (faithful port of `#vista-inicio`).
 *
 * Shows only the simple header (logo + "Ingresar"), the hero section,
 * step cards, and the Login Modal.
 */
@Component({
  selector: 'app-landing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SnowComponent,
    GuirnaldaComponent,
    DecorationLayerComponent,
    EffectsLayerComponent,
    UiPillComponent,
    UiStepCardComponent,
    LandingHeaderComponent,
    LoginModalComponent,
  ],
  templateUrl: './landing-page.html',
})
export class LandingPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly campaign = inject(CampaignStore);

  private readonly paramMap = toSignal(this.route.paramMap ?? of(this.route.snapshot?.paramMap), {
    initialValue: this.route.snapshot?.paramMap,
  });

  readonly slug = computed(() => this.paramMap()?.get('slug') ?? environment.campaignSlug);
  readonly loginOpen = signal(false);

  readonly loaded = resource({
    params: () => this.slug(),
    loader: ({ params }) => {
      if (this.campaign.campaign()?.slug === params) {
        return Promise.resolve(this.campaign.campaign()!);
      }
      return this.campaign.load(params);
    },
  });

  readonly config = this.campaign.config;

  readonly rangoFechas = computed(() => {
    const config = this.config();
    if (!config) return '';
    const inicio = formatDayMonth(dayDate(config.calendario.fechaInicio, 1));
    const fin = formatDayMonth(dayDate(config.calendario.fechaInicio, config.calendario.totalDias));
    return `Del ${inicio} al ${fin}`;
  });

  readonly contacto = computed(() => {
    const config = this.config();
    if (!config) return '';
    return [
      config.negocio.direccion ? `📍 ${config.negocio.direccion}` : '',
      config.contacto.horario ? `🕒 ${config.contacto.horario}` : '',
    ]
      .filter(Boolean)
      .join('  ·  ');
  });

  constructor() {
    effect(() => {
      const config = this.config();
      if (!config) return;
      applyCampaignTheme(config, this.campaign.tituloDocumento());
    });
  }
}
