import { Component, computed, inject, signal, Injectable } from '@angular/core';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';
import { ContentRendererComponent } from '../content/content-renderer';
import { CalculatorComponent } from '../calculator/calculator';
import { formatDayMonth, dayDate } from '../../../domain/dates';
import { UiModalShellComponent } from '../../../shared/ui/molecules';

export type ModalView = { kind: 'dia'; dia: number } | { kind: 'calculadora' };

/** Holds the modal's display state only. */
@Injectable({ providedIn: 'root' })
export class ModalService {
  readonly view = signal<ModalView | null>(null);

  open(view: ModalView): void {
    this.view.set(view);
  }

  close(): void {
    this.view.set(null);
  }
}

/** Single public modal backed by `UiModalShellComponent`. */
@Component({
  selector: 'app-modal',
  imports: [UiModalShellComponent, ContentRendererComponent, CalculatorComponent],
  templateUrl: './modal.html',
})
export class ModalComponent {
  readonly modal = inject(ModalService);
  readonly calendar = inject(CalendarStore);
  readonly campaign = inject(CampaignStore);

  readonly view = this.modal.view;

  readonly title = computed(() => {
    const v = this.view();
    if (!v) return '';
    return v.kind === 'dia' ? (this.locked() ? 'Aún no…' : `Día ${v.dia}`) : '';
  });

  readonly locked = computed(() => {
    const v = this.view();
    if (!v || v.kind !== 'dia') return false;
    return this.calendar.estado(v.dia) === 'bloqueada';
  });

  /** `Vuelve ese día` date for a locked day. */
  readonly abreEl = computed(() => {
    const v = this.view();
    if (!v || v.kind !== 'dia') return '';
    const config = this.campaign.config();
    return config ? formatDayMonth(dayDate(config.calendario.fechaInicio, v.dia)) : '';
  });
}
