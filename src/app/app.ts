import { Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NotificationService, ScopeState, Toast } from '@tinya-code/gas-admin-ui';
import { CampaignStore } from './core/state/campaign.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toast],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class AppComponent {
  readonly notifications = inject(NotificationService);
  private readonly scopeState = inject(ScopeState);
  private readonly campaignStore = inject(CampaignStore);

  constructor() {
    // S3/S5: el selector de tenant del sidebar del panel admin dispara
    // `ScopeState.bump()` (paquete @tinya-code/gas-admin-ui). Reacciona aquí
    // reseteando `CampaignStore` para que no quede campaña del tenant
    // anterior sirviendo datos cruzados tras el cambio de scope. Se queda en
    // la ruta actual; solo se descarta el estado vinculado al scope previo.
    effect(() => {
      void this.scopeState.version();
      this.campaignStore.reset();
    });
  }
}
