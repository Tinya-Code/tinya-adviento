import { describe, expect, it } from 'vitest';
import { InvalidPinError } from '../../domain/contracts';
import { MockCashierAuth } from './mock-cashier-auth';

describe('MockCashierAuth', () => {
  it('resuelve cuando el PIN coincide con el del constructor', async () => {
    const auth = new MockCashierAuth('1234');
    await expect(auth.login('1234')).resolves.toBeUndefined();
  });

  it('lanza InvalidPinError con un PIN incorrecto', async () => {
    const auth = new MockCashierAuth('1234');
    await expect(auth.login('0000')).rejects.toThrow(InvalidPinError);
  });

  it('el PIN por defecto es "1234" y vive solo en este mock', async () => {
    const auth = new MockCashierAuth();
    await expect(auth.login('1234')).resolves.toBeUndefined();
    await expect(auth.login('9999')).rejects.toThrow(InvalidPinError);
  });
});
