import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampaignStore } from '../../../core/state/campaign.store';
import { ModalService } from '../shell/modal';
import { dayDate, formatDayMonth } from '../../../domain/dates';

/** Campaign home (port of `#vista-inicio`). */
@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
})
export class Home {
  private readonly campaign = inject(CampaignStore);
  readonly modal = inject(ModalService);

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
}
