import { Component, computed, inject, input } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';
import { contentOf } from '../../../domain/campaign-rules';
import type { DayContent } from '../../../domain/campaign.types';
import { CouponDay } from './cupon';
import { ImageDay } from './imagen';
import { LinkDay } from './enlace';
import { MessageDay } from './mensaje';
import { VideoDay } from './video';

/** Resolves `contentOf(config, dia)` and renders the matching day-content type.
 * Never uses `innerHTML` with campaign data. */
@Component({
  selector: 'app-content-renderer',
  imports: [CouponDay, ImageDay, LinkDay, MessageDay, VideoDay],
  templateUrl: './content-renderer.html',
})
export class ContentRenderer {
  readonly dia = input.required<number>();

  private readonly campaign = inject(CampaignStore);

  readonly config = this.campaign.config;

  readonly content = computed<DayContent>(() => {
    const config = this.config();
    const dia = this.dia();
    return config ? contentOf(config, dia) : { tipo: 'mensaje', titulo: 'Sorpresa', icono: '🎁', texto: '' };
  });
}
