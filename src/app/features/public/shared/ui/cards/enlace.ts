import { Component, computed, input } from '@angular/core';
import { safeUrl } from '../../../../../domain/url';
import type { DayContent } from '../../../../../domain/campaign.types';

/** Enlace del día: emoji + título + texto + botón `.btn` que abre la URL
 * (port of `tpl-enlace`). */
@Component({
  selector: 'app-enlace-day',
  imports: [],
  templateUrl: './enlace.html',
})
export class LinkDayComponent {
  readonly content = input.required<DayContent>();

  readonly href = computed(() => safeUrl(this.content().url));
}
