import { Component, input } from '@angular/core';
import type { DayContent } from '../../../../../domain/campaign.types';

/** Mensaje del día: emoji grande + título + texto (port of `tpl-mensaje`). */
@Component({
  selector: 'app-mensaje-day',
  imports: [],
  templateUrl: './mensaje.html',
})
export class MessageDayComponent {
  readonly content = input.required<DayContent>();
}
