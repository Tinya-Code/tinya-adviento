import { Injectable, computed, inject, signal } from '@angular/core';
import { CAMPAIGN_API } from '../tokens';
import type { CellState } from '../../domain/campaign.types';
import {
  cellGlyph,
  counterText,
  daysOf,
  isAvailable,
  isToday,
} from '../../domain/campaign-rules';
import { CampaignStore } from './campaign.store';

/**
 * Derived state of the calendar: which days exist, which are open, which one
 * is today, and the act of opening a day (which goes through the API so the
 * server stays authoritative).
 */
@Injectable({ providedIn: 'root' })
export class CalendarStore {
  private readonly api = inject(CAMPAIGN_API);
  private readonly campaignStore = inject(CampaignStore);

  /** Days opened by this client on top of what the API already reported. */
  private readonly localOpened = signal<ReadonlySet<number>>(new Set());
  /** Prevents duplicate concurrent openDay calls while the first request is in flight. */
  private readonly openingDays = new Set<number>();

  readonly dias = computed(() => {
    const config = this.campaignStore.config();
    return config ? daysOf(config.calendario) : [];
  });

  readonly disponibles = computed(() => {
    const config = this.campaignStore.config();
    if (!config) return [];
    const today = this.campaignStore.today();
    return this.dias().filter((dia) => isAvailable(config.calendario, dia, today));
  });

  readonly abiertos = computed<number[]>(() => {
    const fromApi = new Set(this.campaignStore.campaign()?.openedDays ?? []);
    for (const dia of this.localOpened()) fromApi.add(dia);
    return [...fromApi].sort((a, b) => a - b);
  });

  estado(dia: number): CellState {
    const config = this.campaignStore.config();
    if (!config) return 'bloqueada';
    const disponible = isAvailable(config.calendario, dia, this.campaignStore.today());
    if (disponible && this.abiertos().includes(dia)) return 'abierta';
    return disponible ? 'libre' : 'bloqueada';
  }

  esHoy(dia: number): boolean {
    const config = this.campaignStore.config();
    return !!config && isToday(config.calendario, dia, this.campaignStore.today());
  }

  /** Icon rendered on the cell face. */
  glifo(dia: number): string {
    const config = this.campaignStore.config();
    if (!config) return '🔒';
    const disponible = isAvailable(config.calendario, dia, this.campaignStore.today());
    return cellGlyph(config, dia, disponible && this.abiertos().includes(dia), disponible);
  }

  /** Header counter, e.g. `Abriste 3 de 10 disponibles`. */
  contador(): string {
    const config = this.campaignStore.config();
    if (!config) return '';
    const abiertos = this.abiertos();
    const abiertosDisponibles = this.disponibles().filter((dia) => abiertos.includes(dia)).length;
    return counterText(config, this.disponibles().length, abiertosDisponibles);
  }

  /** Opens a day; locked days are refused locally without calling the API. */
  async abrir(dia: number): Promise<void> {
    const config = this.campaignStore.config();
    const campaign = this.campaignStore.campaign();
    if (!config || !campaign) return;
    if (!isAvailable(config.calendario, dia, this.campaignStore.today())) return;
    if (this.abiertos().includes(dia) || this.openingDays.has(dia)) return;

    this.openingDays.add(dia);
    const previous = this.localOpened();
    const optimistic = new Set(previous);
    optimistic.add(dia);
    this.localOpened.set(optimistic);

    try {
      const opened = await this.api.openDay(campaign.id, dia);
      this.localOpened.set(new Set(opened));
    } catch (err) {
      this.localOpened.set(previous);
      throw err;
    } finally {
      this.openingDays.delete(dia);
    }
  }
}
