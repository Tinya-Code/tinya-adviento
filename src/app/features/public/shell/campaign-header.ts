import { Component, inject } from '@angular/core';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';

/** Campaign header: logo, titles, greeting and the open-days counter. */
@Component({
  selector: 'app-campaign-header',
  template: `
    <header class="relative z-2 px-4 pt-3 pb-1 text-center">
      @if (campaign.config(); as config) {
        <div class="text-4xl">{{ config.negocio.logo }}</div>
        <h1
          class="font-navidad text-[clamp(2rem,7vw,4rem)] leading-tight font-bold text-acento"
        >
          {{ config.pagina.titulo }}
        </h1>
        <p class="my-1.5">{{ config.pagina.subtitulo }}</p>
        <p class="font-black tracking-wide">{{ config.negocio.nombre }}</p>
      }
      @if (campaign.saludo(); as saludo) {
        <p class="mx-auto my-2 max-w-[44ch] italic">{{ saludo }}</p>
      }
      @if (calendar.contador(); as contador) {
        <span
          class="inline-block rounded-full border border-dashed border-acento px-3.5 py-1 text-sm"
          >{{ contador }}</span
        >
      }
    </header>
  `,
})
export class CampaignHeader {
  readonly campaign = inject(CampaignStore);
  readonly calendar = inject(CalendarStore);
}
