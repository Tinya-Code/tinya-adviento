import { Injectable, computed, inject, signal } from '@angular/core';
import { CAMPAIGN_API } from '../tokens';
import type { Campaign, ThemeColors } from '../../domain/campaign.types';
import { greetingText } from '../../domain/campaign-rules';
import { todayInLima } from '../../domain/dates';
import { TEMAS } from '../../domain/campaign.constants';
import { environment } from '../../../environments/environment';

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
    return config ? TEMAS[config.tema ?? 'clasico'] : null;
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
    this.campaign.set(campaign);
    this.today.set(todayInLima());
    return campaign;
  }

  /**
   * Loads the deployment's campaign for routes that carry no `:slug`
   * (`/v/:code`), so config-dependent UI (business name,
   * `canje.metodo`) works outside `/c/:slug/**`. No-op when a campaign is
   * already loaded; best-effort — on failure the caller keeps validating
   * codes with an empty config instead of crashing.
   */
  async ensureLoaded(): Promise<void> {
    if (this.campaign()) return;
    try {
      await this.load(environment.campaignSlug);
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
