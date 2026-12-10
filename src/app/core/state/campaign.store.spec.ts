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

  it('keeps the cleaned calendar config: unlockMode without a simulated date', async () => {
    const store = setup();
    await store.load('aviento');

    const calendario = store.config()?.calendario;
    expect(calendario?.unlockMode).toBe('fecha');
    expect(calendario).not.toHaveProperty('fechaSimulada');
    expect(calendario).not.toHaveProperty('modo');
  });

  it('keeps the redemption config without local secrets', async () => {
    const store = setup();
    await store.load('aviento');

    const canje = store.config()?.canje;
    expect(canje).toEqual({ metodo: 'ambos', vence: '2026-12-31' });
    expect(canje).not.toHaveProperty('pin');
    expect(canje).not.toHaveProperty('secreto');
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
    store.setToday(new Date(2026, 11, 8));

    expect(store.saludo()).toContain('sorpresa para ti hoy');
    expect(store.saludo()).toContain('días');
  });

  it('builds the document title from page and business name', async () => {
    const store = setup();
    await store.load('aviento');

    expect(store.tituloDocumento()).toBe('Calendario de Adviento · Peluquería Estilo Norte');
  });
});
