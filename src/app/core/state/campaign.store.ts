import { Injectable, computed, inject, signal } from '@angular/core';
import { CAMPAIGN_API } from '../tokens';
import type { Campaign } from '../../domain/campaign.types';
import { greetingText } from '../../domain/campaign-rules';
import { todayInLima } from '../../domain/dates';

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

  readonly colores = computed(() => this.config()?.colores ?? null);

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

  /** Moves "today" forward (used by the shell clock and by tests). */
  setToday(date: Date): void {
    this.today.set(date);
  }
}
