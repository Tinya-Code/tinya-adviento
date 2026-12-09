import { Injectable, inject, signal } from '@angular/core';
import { CASHIER_AUTH } from '../../../core/tokens';
import type { CashierAuthApi } from '../../../domain/contracts';

/**
 * Cashier session (Fase 3 mock). Holds the authenticated state in an
 * in-memory signal only — no localStorage. Fase 4 replaces this behind
 * `cashierGuard` + an API-backed session.
 */
@Injectable({ providedIn: 'root' })
export class CashierSession {
  private readonly api = inject(CASHIER_AUTH);

  readonly autenticado = signal(false);

  async login(pin: string): Promise<void> {
    await this.api.login(pin);
    this.autenticado.set(true);
  }

  logout(): void {
    this.autenticado.set(false);
  }
}
