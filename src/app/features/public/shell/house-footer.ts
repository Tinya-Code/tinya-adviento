import { Component, inject } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';
import { ChimneyComponent } from './chimney';
import { SnowmanComponent } from './snowman';
import { SocialWallComponent } from './social-wall';

/**
 * Full public footer scene (port of `doc/calendario-adviento-v2.html` lines
 * 134-195): chimney with smoke puffs, roof tiles, facade with the business
 * sign and social wall/contact chips, garden, snowman and candy canes.
 *
 * Presentational only: reads `CampaignStore` signals. Ornament subcomponents
 * (chimney, snowman) capture no pointer events. Keeps `config.pagina.pie`
 * below the business sign.
 */
@Component({
  selector: 'app-house-footer',
  templateUrl: './house-footer.html',
  styleUrl: './house-footer.css',
  imports: [ChimneyComponent, SnowmanComponent, SocialWallComponent],
})
export class HouseFooterComponent {
  readonly campaign = inject(CampaignStore);

  /** Candy-cane path under the roof (port of `Casa.iniciar`). */
  readonly carambanosPath = Array.from({ length: 30 }, (_, i) =>
    `M${i * 30 + 8} 0h14l-7 ${10 + (i % 3) * 6}z`,
  ).join('');
}
