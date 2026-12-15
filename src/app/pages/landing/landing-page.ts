import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { LANDING_CONFIG } from '../../data/landing.config';
import { dayDate, formatDayMonth } from '../../domain/dates';
import { applyCampaignTheme } from '../../features/public/shared/campaign-theme';
import { DecorationLayerComponent } from '../../features/public/components/decoration-layer';
import { EffectsLayerComponent } from '../../features/public/components/effects-layer';
import { GuirnaldaComponent } from '../../features/public/components/guirnalda';
import { SnowComponent } from '../../features/public/components/snow';
import { TinyaCreditSignComponent } from '../../features/public/components/tinya-credit-sign';
import { UiButtonComponent } from '../../features/public/shared/ui/atoms';
import { UiStepCardComponent } from '../../features/public/shared/ui/molecules';
import { LandingHeaderComponent } from '../../features/public/landing/landing-header/landing-header';
import { LoginModalComponent } from '../../features/public/landing/login-modal/login-modal';
import { ClientLoginModalComponent } from '../../features/public/landing/login-modal/client-login-modal';
import { environment } from '../../../environments/environment';

/**
 * Clean campaign landing page (faithful port of `#vista-inicio`).
 *
 * Renders from the landing's own local `LANDING_CONFIG`, never from the API
 * campaign config: the campaign is loaded only when the visitor enters the
 * calendar (odd/tasks/interacciones-landing-mocks.md S2). Shows only the
 * simple header (logo + "Ingresar"), the hero section, step cards, and the
 * Login Modal.
 */
@Component({
  selector: 'app-landing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SnowComponent,
    GuirnaldaComponent,
    DecorationLayerComponent,
    EffectsLayerComponent,
    UiButtonComponent,
    UiStepCardComponent,
    LandingHeaderComponent,
    LoginModalComponent,
    ClientLoginModalComponent,
    TinyaCreditSignComponent,
  ],
  templateUrl: './landing-page.html',
})
export class LandingPageComponent {
  private readonly route = inject(ActivatedRoute);

  private readonly paramMap = toSignal(this.route.paramMap ?? of(this.route.snapshot?.paramMap), {
    initialValue: this.route.snapshot?.paramMap,
  });

  readonly slug = computed(() => this.paramMap()?.get('slug') ?? environment.campaignSlug);
  readonly loginOpen = signal(false);
  readonly clientLoginOpen = signal(false);

  /** The landing's own config — not the campaign config served by the API. */
  readonly config = LANDING_CONFIG;

  readonly rangoFechas = `Del ${formatDayMonth(dayDate(LANDING_CONFIG.calendario.fechaInicio, 1))} al ${formatDayMonth(
    dayDate(LANDING_CONFIG.calendario.fechaInicio, LANDING_CONFIG.calendario.totalDias),
  )}`;

  readonly contacto = [
    LANDING_CONFIG.negocio.direccion ? `📍 ${LANDING_CONFIG.negocio.direccion}` : '',
    LANDING_CONFIG.contacto.horario ? `🕒 ${LANDING_CONFIG.contacto.horario}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ');

  constructor() {
    applyCampaignTheme(
      LANDING_CONFIG.colores,
      LANDING_CONFIG.diseno,
      `${LANDING_CONFIG.pagina.titulo} · ${LANDING_CONFIG.negocio.nombre}`,
    );
  }
}
