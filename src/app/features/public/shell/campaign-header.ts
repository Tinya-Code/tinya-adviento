import { Component, inject } from '@angular/core';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CampaignStore } from '../../../core/state/campaign.store';

/** Campaign header: logo, titles, greeting and the open-days counter. */
@Component({
  selector: 'app-campaign-header',
  templateUrl: './campaign-header.html',
})
export class CampaignHeaderComponent {
  readonly campaign = inject(CampaignStore);
  readonly calendar = inject(CalendarStore);
}
