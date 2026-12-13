import { describe, expect, it } from 'vitest';
import { campaignEndISO } from './campaign-rules';

describe('campaignEndISO', () => {
  it('returns the last campaign day: totalDias days starting at fechaInicio', () => {
    expect(
      campaignEndISO({ totalDias: 12, fechaInicio: '2026-12-13', unlockMode: 'fecha' }),
    ).toBe('2026-12-24');
  });

  it('clamps totalDias to at least 1 (single-day campaign ends on its start date)', () => {
    expect(campaignEndISO({ totalDias: 1, fechaInicio: '2026-12-24', unlockMode: 'fecha' })).toBe('2026-12-24');
  });

  it('works across month and year boundaries', () => {
    expect(campaignEndISO({ totalDias: 31, fechaInicio: '2026-12-01', unlockMode: 'fecha' })).toBe('2026-12-31');
    expect(campaignEndISO({ totalDias: 7, fechaInicio: '2026-12-25', unlockMode: 'fecha' })).toBe('2026-12-31');
  });
});
