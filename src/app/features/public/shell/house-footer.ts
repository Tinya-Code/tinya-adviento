import { Component, inject } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';

/**
 * Public footer: the business sign only (the user's gutted footer — the
 * house scene, social wall, address chip and `pagina.pie` were removed and
 * their code deleted; see odd/tasks/interacciones-landing-mocks.md S5).
 *
 * Presentational only: reads `CampaignStore` signals.
 */
@Component({
  selector: 'app-house-footer',
  templateUrl: './house-footer.html',
  styleUrl: './house-footer.css',
})
export class HouseFooterComponent {
  readonly campaign = inject(CampaignStore);
}
