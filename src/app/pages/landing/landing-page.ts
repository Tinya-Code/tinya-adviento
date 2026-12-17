import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import { CAMPAIGN_API } from '../../core/tokens';
import type { PublicCampaignSummary } from '../../domain/contracts';
import { LANDING_CONFIG } from '../../data/landing.config';
import { TEMAS } from '../../domain/campaign.constants';
import { dayDate, formatDayMonth } from '../../domain/dates';

function isImageLogoUrl(value?: string): boolean {
  return Boolean(value && /^(https?:\/\/|\/|data:image\/)/i.test(value.trim()));
}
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
    RouterLink,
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
  private readonly campaignApi = inject(CAMPAIGN_API, { optional: true });

  private readonly paramMap = toSignal(this.route.paramMap ?? of(this.route.snapshot?.paramMap), {
    initialValue: this.route.snapshot?.paramMap,
  });

  /** The business slug from the route — `null` at `/` (no business context). */
  readonly slug = computed(() => this.paramMap()?.get('slug') ?? null);
  readonly loginOpen = signal(false);
  readonly clientLoginOpen = signal(false);
  readonly businesses = signal<PublicCampaignSummary[]>([]);
  readonly businessBrand = signal<{
    nombre: string;
    logo: string;
    tema?: string;
    subtitulo?: string;
  } | null>(null);
  readonly displayLogo = computed(
    () => this.businessBrand()?.logo || this.config.negocio.logo,
  );
  readonly displayLogoIsUrl = computed(() => isImageLogoUrl(this.displayLogo()));
  readonly displayBusinessName = computed(
    () => this.businessBrand()?.nombre || null,
  );
  readonly displaySubtitle = computed(
    () => this.businessBrand()?.subtitulo || this.config.pagina.subtitulo,
  );

  isImageLogo(logo: string): boolean {
    return isImageLogoUrl(logo);
  }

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

    effect(() => {
      const currentSlug = this.slug();
      if (!currentSlug) {
        this.businessBrand.set(null);
        applyCampaignTheme(
          this.config.colores,
          this.config.diseno,
          `${this.config.pagina.titulo} · ${this.config.negocio.nombre}`,
        );
        if (this.campaignApi?.listLive) {
          void Promise.resolve(this.campaignApi.listLive())
            .then((items) => {
              if (!this.slug()) this.businesses.set(items ?? []);
            })
            .catch(() => {
              if (!this.slug()) this.businesses.set([]);
            });
        }
        return;
      }

      this.businesses.set([]);
      this.businessBrand.set(null);
      if (this.campaignApi?.getBySlug) {
        void Promise.resolve(this.campaignApi.getBySlug(currentSlug))
          .then((campaign) => {
            if (this.slug() !== currentSlug || !campaign) return;
            const rawName = campaign.config?.negocio?.nombre;
            const rawLogo = campaign.config?.negocio?.logo;
            const rawTema = campaign.config?.tema;
            const rawSub = campaign.config?.pagina?.subtitulo;
            const nombre = typeof rawName === 'string' ? rawName.trim() : '';
            const logo = typeof rawLogo === 'string' ? rawLogo.trim() : '';
            const tema = typeof rawTema === 'string' ? rawTema.trim() : undefined;
            const subtitulo = typeof rawSub === 'string' ? rawSub.trim() : undefined;
            if (nombre || logo || tema || subtitulo) {
              this.businessBrand.set({
                nombre,
                logo: logo || this.config.negocio.logo,
                tema,
                subtitulo,
              });
            }
            const palette = (tema && TEMAS[tema]) ? TEMAS[tema] : this.config.colores;
            const title = nombre
              ? `${nombre} · ${this.config.pagina.titulo}`
              : `${this.config.pagina.titulo} · ${this.config.negocio.nombre}`;
            applyCampaignTheme(palette, this.config.diseno, title);
          })
          .catch(() => {
            if (this.slug() === currentSlug) {
              this.businessBrand.set(null);
            }
          });
      }
    });
  }
}
