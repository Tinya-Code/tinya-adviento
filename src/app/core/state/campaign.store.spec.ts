import { TestBed } from '@angular/core/testing';
import { CampaignStore } from './campaign.store';
import { CAMPAIGN_API } from '../tokens';
import { MockCampaignApi } from '../../data/mocks/mock-campaign-api';

describe('CampaignStore', () => {
  const setup = (api = new MockCampaignApi()) => {
    TestBed.configureTestingModule({
      providers: [CampaignStore, { provide: CAMPAIGN_API, useValue: api }],
    });
    return TestBed.inject(CampaignStore);
  };

  it('loads a campaign by slug', async () => {
    const store = setup();
    const campaign = await store.load('aviento');

    expect(campaign.status).toBe('live');
    expect(store.campaign()?.slug).toBe('aviento');
    expect(store.config()?.negocio.nombre).toBe('Peluquería Estilo Norte');
  });

  it('rejects an unknown slug with a typed error', async () => {
    const store = setup();
    await expect(store.load('no-existe')).rejects.toThrow('not found');
  });

  it('exposes the live theme colors used by the public shell', async () => {
    const store = setup();
    await store.load('aviento');

    expect(store.colores()?.acento).toBe('#f2c14e');
    expect(store.colores()?.fondo1).toBe('#14392a');
  });

  it('resolves the configured tema palette (polar) and falls back to clasico without tema', async () => {
    const polar = setup(new MockCampaignApi({ tema: 'polar' }));
    await polar.load('aviento');
    expect(polar.colores()?.acento).toBe('#bfe9ff');
    expect(polar.colores()?.fondo1).toBe('#1d4e7a');

    TestBed.resetTestingModule();
    const sinTema = setup(new MockCampaignApi({ tema: undefined }));
    await sinTema.load('aviento');
    expect(sinTema.colores()?.acento).toBe('#f2c14e');
    expect(sinTema.colores()?.fondo1).toBe('#14392a');
  });

  it('keeps the cleaned calendar config: unlockMode without a simulated date', async () => {
    const store = setup();
    await store.load('aviento');

    const calendario = store.config()?.calendario;
    expect(calendario?.unlockMode).toBe('fecha');
    expect(calendario).not.toHaveProperty('fechaSimulada');
    expect(calendario).not.toHaveProperty('modo');
  });

  it('no longer carries a redemption (canje) block in the config', async () => {
    const store = setup();
    await store.load('aviento');

    expect(store.config()).not.toHaveProperty('canje');
  });

  it('greets with the Christmas message on December 24th', async () => {
    const store = setup();
    await store.load('aviento');
    store.setToday(new Date(2026, 11, 24));

    expect(store.saludo()).toContain('Feliz Navidad');
    expect(store.saludo()).toContain('Peluquería Estilo Norte');
  });

  it('greets with the countdown message while the campaign is running', async () => {
    const store = setup();
    await store.load('aviento');
    store.setToday(new Date(2026, 11, 20));

    expect(store.saludo()).toContain('sorpresa para ti hoy');
    expect(store.saludo()).toContain('días');
  });

  it('builds the document title from page and business name', async () => {
    const store = setup();
    await store.load('aviento');

    expect(store.tituloDocumento()).toBe('Calendario de Adviento · Peluquería Estilo Norte');
  });

  it('descarta la campaña cargada al resetear (cambio de scope, S3)', async () => {
    const store = setup();
    await store.load('aviento');

    expect(store.campaign()?.slug).toBe('aviento');

    store.reset();

    expect(store.campaign()).toBeNull();
  });
});
