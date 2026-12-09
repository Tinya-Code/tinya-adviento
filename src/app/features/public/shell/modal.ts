import { Component, computed, inject, signal, Injectable } from '@angular/core';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';
import { ContentRenderer } from '../content/content-renderer';
import { CalculatorComponent } from '../calculator/calculator';
import { formatDayMonth, dayDate } from '../../../domain/dates';

export type ModalView = { kind: 'dia'; dia: number } | { kind: 'calculadora' }; // Fase 3 extends this union

/** Holds the modal's display state only. Opening/closing days is orchestrated
 * by the grids writer (it opens the store, then calls `modal.open(...)`). */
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

/** Single modal (port of `#modal`). Header with `bg-primario` + `font-navidad`
 * title and `×` close button; click on the backdrop closes it and `Esc` closes
 * it natively. Content is chosen with `@switch (view().kind)`; for `'dia'`
 * renders the day view (locked day → "Aún no…", available → content). */
@Component({
  selector: 'app-modal',
  imports: [ContentRenderer, CalculatorComponent],
  templateUrl: './modal.html',
  styleUrl: './modal.css',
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

  /** Clicking the backdrop (the dialog itself, not its content) closes it. */
  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.modal.close();
  }
}
