import { Component, inject, signal } from '@angular/core';
import { CashierSession } from './cashier-session';
import { CashierPanel } from './cashier-panel';
import { CampaignStore } from '../../../core/state/campaign.store';

/**
 * Cashier login (port of `tpl-login`). PIN check goes through
 * `CashierSession` → `CASHIER_AUTH` only; never `canje.pin`/`canje.secreto`.
 * On success renders `app-cashier-panel` while `session.autenticado()`.
 */
@Component({
  selector: 'app-cashier-login',
  imports: [CashierPanel],
  templateUrl: './cashier-login.html',
})
export class CashierLogin {
  readonly session = inject(CashierSession);
  private readonly campaign = inject(CampaignStore);

  constructor() {
    // `/caja` sits outside `/c/:slug/**`: load campaign context so the panel
    // can honour `canje.metodo` (no-op when it is already loaded).
    void this.campaign.ensureLoaded();
  }

  readonly pin = signal('');
  readonly error = signal('');

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.error.set('');
    try {
      await this.session.login(this.pin());
    } catch {
      this.error.set('PIN incorrecto');
    }
  }
}
