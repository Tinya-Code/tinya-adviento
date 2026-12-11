import { Component, computed, inject, input } from '@angular/core';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { contentOf } from '../../../../domain/campaign-rules';
import type { DayContent } from '../../../../domain/campaign.types';
import { CouponDayComponent } from './cards/cupon';
import { ImageDayComponent } from './cards/imagen';
import { LinkDayComponent } from './cards/enlace';
import { MessageDayComponent } from './cards/mensaje';
import { VideoDayComponent } from './cards/video';

/** Resolves `contentOf(config, dia)` and renders the matching day-content type.
 * Never uses `innerHTML` with campaign data. */
@Component({
  selector: 'app-content-renderer',
  imports: [CouponDayComponent, ImageDayComponent, LinkDayComponent, MessageDayComponent, VideoDayComponent],
  templateUrl: './content-renderer.html',
})
export class ContentRendererComponent {
  readonly dia = input.required<number>();

  private readonly campaign = inject(CampaignStore);

  readonly config = this.campaign.config;

  readonly content = computed<DayContent>(() => {
    const config = this.config();
    const dia = this.dia();
    return config ? contentOf(config, dia) : { tipo: 'mensaje', titulo: 'Sorpresa', icono: '🎁', texto: '' };
  });
}
