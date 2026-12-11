import { Component, computed, input } from '@angular/core';
import { safeUrl } from '../../../../../domain/url';
import type { DayContent } from '../../../../../domain/campaign.types';

/** Imagen del día: `` con URL segura + pie de foto (port of `tpl-imagen`). */
@Component({
  selector: 'app-imagen-day',
  imports: [],
  templateUrl: './imagen.html',
})
export class ImageDayComponent {
  readonly content = input.required<DayContent>();

  readonly src = computed(() => safeUrl(this.content().url));
}
