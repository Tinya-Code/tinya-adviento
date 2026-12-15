import { inject, Injectable } from '@angular/core';
import { CalendarStore } from '../state/calendar.store';
import { CampaignStore } from '../state/campaign.store';
import { ModalService } from '../../features/public/overlays/modal';
import { EffectsService } from '../../features/public/services/effects.service';
import { contentOf, isAvailable } from '../../domain/campaign-rules';

/**
 * Calendar orchestration: coordinates store mutations, effects and modal
 * when a day cell is clicked. Keeps `CalendarBoardComponent` purely
 * presentational (grid strategy + click delegation only).
 */
@Injectable({ providedIn: 'root' })
export class CalendarOrchestratorService {
  private readonly campaign = inject(CampaignStore);
  private readonly calendar = inject(CalendarStore);
  private readonly modal = inject(ModalService);
  private readonly effects = inject(EffectsService);

  /**
   * Open a calendar day: mark it in the store, fire the day effect once
   * (Contract B) for newly-opened days, and show the modal (Contract A).
   */
  async abrir(dia: number): Promise<void> {
    const config = this.campaign.config();
    if (!config) return;

    const nueva =
      isAvailable(config.calendario, dia, this.campaign.today()) &&
      !this.calendar.abiertos().includes(dia);

    if (nueva) {
      this.effects.dia(contentOf(config, dia).tipo);
    }

    await this.calendar.abrir(dia);
    this.modal.open({ kind: 'dia', dia });
  }
}
