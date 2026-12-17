import {
  clearClientSession,
  readClientSessions,
  rememberCampaignTenant,
  resolveClientToken,
  setClientSession,
} from './client-sessions';

describe('client-sessions (multi-tenant-links S5)', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  it('stores independent tokens per tenantId without overwriting other tenants', () => {
    setClientSession({ tenantId: 't_cafe', slug: 'cafe-sol', token: 'tok-cafe' });
    setClientSession({ tenantId: 't_mia', slug: 'mia-beauty', token: 'tok-mia' });

    expect(readClientSessions()).toEqual({
      t_cafe: 'tok-cafe',
      t_mia: 'tok-mia',
    });
    expect(resolveClientToken({ tenantId: 't_cafe' })).toBe('tok-cafe');
    expect(resolveClientToken({ tenantId: 't_mia' })).toBe('tok-mia');
    expect(resolveClientToken({ slug: 'cafe-sol' })).toBe('tok-cafe');
    expect(resolveClientToken({ slug: 'mia-beauty' })).toBe('tok-mia');
    expect(resolveClientToken({ tenantId: 't_other', slug: 'other' })).toBeNull();
  });

  it('resolves token by campaignId once rememberCampaignTenant records the mapping', () => {
    setClientSession({ tenantId: 't_mia', slug: 'mia-beauty', token: 'tok-mia' });
    rememberCampaignTenant({ slug: 'mia-beauty', campaignId: 'c_mia', tenantId: 't_mia' });

    expect(resolveClientToken({ campaignId: 'c_mia' })).toBe('tok-mia');
    expect(resolveClientToken({ campaignId: 'c_unknown' })).toBeNull();
  });

  it('clearClientSession removes only the target tenant and preserves all others', () => {
    setClientSession({ tenantId: 't_cafe', slug: 'cafe-sol', token: 'tok-cafe' });
    setClientSession({ tenantId: 't_mia', slug: 'mia-beauty', token: 'tok-mia' });

    clearClientSession({ tenantId: 't_cafe', slug: 'cafe-sol' });

    expect(resolveClientToken({ tenantId: 't_cafe' })).toBeNull();
    expect(resolveClientToken({ tenantId: 't_mia' })).toBe('tok-mia');
  });
});
