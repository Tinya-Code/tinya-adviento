import { Injectable, computed, inject, signal } from '@angular/core';
import { CAMPAIGN_API } from '../tokens';
import type { Campaign, ThemeColors } from '../../domain/campaign.types';
import { greetingText } from '../../domain/campaign-rules';
import { todayInLima } from '../../domain/dates';
import { DESIGN_DEFAULT, INTRO_DEFAULT, TEMAS } from '../../domain/campaign.constants';

/**
 * Holds the loaded campaign and its derived, presentation-ready values.
 * Data comes only from `CAMPAIGN_API`; nothing here touches localStorage.
 */
@Injectable({ providedIn: 'root' })
export class CampaignStore {
  private readonly api = inject(CAMPAIGN_API);

  readonly campaign = signal<Campaign | null>(null);

  /** Campaign "now", resolved in America/Lima and refreshed on every load. */
  readonly today = signal<Date>(todayInLima());

  readonly config = computed(() => this.campaign()?.config ?? null);

  readonly colores = computed<ThemeColors | null>(() => {
    const config = this.config();
    return config ? (TEMAS[config.tema ?? 'clasico'] ?? TEMAS['clasico']) : null;
  });

  readonly saludo = computed(() => {
    const config = this.config();
    return config ? greetingText(config, this.today()) : '';
  });

  readonly tituloDocumento = computed(() => {
    const config = this.config();
    return config ? `${config.pagina.titulo} · ${config.negocio.nombre}` : '';
  });

  async load(slug: string): Promise<Campaign> {
    const campaign = await this.api.getBySlug(slug);
    // adviento-config-cleanup S2-S4: el API sólo sirve `diseno.tipo` e
    // `intro.animacion`; el resto de la UI es del frontend y se rellena
    // acá, en el borde, para que todos los consumidores (calendar,
    // loading-screen, rules) vean siempre el config completo sin `??`
    // repartidos. `nieve` se descarta aunque un API viejo o un fixture lo
    // traiga: la nieve vive en SNOW_DEFAULT/LANDING_CONFIG (S1).
    const { nieve: _nieveLegacy, ...base } = campaign.config as typeof campaign.config & {
      nieve?: unknown;
    };
    const negocio = base.negocio as Partial<typeof base.negocio> | undefined;
    const pagina = base.pagina as Partial<typeof base.pagina> | undefined;
    const calendario = base.calendario as Partial<typeof base.calendario> | undefined;
    const normalized: Campaign = {
      ...campaign,
      config: {
        ...base,
        negocio: {
          ...negocio,
          nombre: negocio?.nombre ?? '',
          logo: negocio?.logo || '🎄',
          prefijo: negocio?.prefijo || 'AV',
        },
        pagina: {
          ...pagina,
          titulo: pagina?.titulo || 'Calendario de Adviento',
          subtitulo: pagina?.subtitulo ?? '',
          pie: pagina?.pie ?? '',
        },
        calendario: {
          ...calendario,
          totalDias: calendario?.totalDias ?? 12,
          fechaInicio: calendario?.fechaInicio || '2026-12-13',
          unlockMode: calendario?.unlockMode ?? 'fecha',
        },
        dias: base.dias ?? {},
        tema: base.tema && base.tema in TEMAS ? base.tema : 'clasico',
        diseno: { ...DESIGN_DEFAULT, ...(base.diseno ?? {}) },
        intro: {
          ...INTRO_DEFAULT,
          ...(base.intro ?? {}),
          animacion: base.intro?.animacion || INTRO_DEFAULT.animacion,
          mensajes: { ...INTRO_DEFAULT.mensajes, ...(base.intro?.mensajes ?? {}) },
        },
      },
    };
    this.campaign.set(normalized);
    this.today.set(todayInLima());
    return normalized;
  }

  /**
   * Loads the deployment's campaign for routes that carry no `:slug`
   * (`/v/:code`), so config-dependent UI (business name,
   * `canje.metodo`) works outside `/c/:slug/**`. No-op when a campaign is
   * already loaded; best-effort — on failure the caller keeps validating
   * codes with an empty config instead of crashing.
   */
  /**
   * adviento-config-cleanup S8 / multi-tenant-links S2: loads the campaign
   * for `slug`. There is NO default slug — without a slug there is no
   * tenant and nothing is loaded. A campaign already loaded for ANOTHER
   * slug does not satisfy this — the public guard needs the campaign of
   * the URL to compare its tenant with the session tenant.
   */
  async ensureLoaded(slug: string): Promise<void> {
    const current = this.campaign();
    if (current && current.slug === slug) return;
    try {
      await this.load(slug);
    } catch {
      /* no campaign context: config-dependent UI stays empty */
    }
  }

  /** Moves "today" forward (used by the shell clock and by tests). */
  setToday(date: Date): void {
    this.today.set(date);
  }

  /**
   * Descarta la campaña cargada. Se invoca al cambiar de scope desde el
   * selector de tenant del sidebar del panel admin (S3/S5): tras el cambio
   * el transporte ya va a pedir `?tenantId=<nuevo>`, así que no debe seguir
   * sirviendo la campaña del tenant anterior.
   */
  reset(): void {
    this.campaign.set(null);
  }
}
