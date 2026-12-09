/**
 * Cashier PIN check used while the real API does not exist yet (Fase 3).
 *
 * The default PIN lives ONLY here — never in campaign config (PLAN-FASES L8).
 */

import { InvalidPinError, type CashierAuthApi } from '../../domain/contracts';

export class MockCashierAuth implements CashierAuthApi {
  constructor(private readonly pin = '1234') {}

  async login(pin: string): Promise<void> {
    if (pin !== this.pin) throw new InvalidPinError();
  }
}
