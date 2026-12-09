import { Component, inject } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';

/**
 * Minimal public footer (port of the `data-ref="pie-nombre"` block).
 * Fase 2 adds the house scene: chimney, snowman, social wall and contact.
 */
@Component({
  selector: 'app-house-footer',
  template: `
    <footer class="px-4 pt-14 pb-4 text-center text-sm">
      @if (campaign.config(); as config) {
        <h2
          class="mx-auto mb-2 inline-block rounded-xl border-4 border-[#3b2415] bg-[#a9743f] px-4 py-1.5 font-navidad text-2xl font-bold text-[#fff8ec] shadow-lg"
        >
          {{ config.negocio.logo }} {{ config.negocio.nombre }}
        </h2>
        <p class="opacity-75">{{ config.pagina.pie }}</p>
      }
    </footer>
  `,
})
export class HouseFooter {
  readonly campaign = inject(CampaignStore);
}
