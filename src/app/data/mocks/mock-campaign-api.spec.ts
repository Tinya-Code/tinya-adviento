import { describe, expect, it } from 'vitest';
import { CampaignNotFoundError } from '../../domain/contracts';
import { MockCampaignApi } from './mock-campaign-api';

/** Multiple campaign configurations served from per-slug JSON files (S3). */
describe('MockCampaignApi (per-resource JSON)', () => {
  it('serves the aviento campaign from its own JSON file', async () => {
    const campaign = await new MockCampaignApi().getBySlug('aviento');
    expect(campaign.slug).toBe('aviento');
    expect(campaign.status).toBe('live');
    expect(campaign.config.negocio.nombre).toBe('Peluquería Estilo Norte');
    expect(campaign.config.diseno.tipo).toBe('mosaico');
    expect(campaign.config.calendario.totalDias).toBe(12);
  });

  it('serves a second, distinct campaign by slug', async () => {
    const api = new MockCampaignApi();
    const aviento = await api.getBySlug('aviento');
    const cafe = await api.getBySlug('estacion-cafe');
    expect(cafe.config.negocio.nombre).toBe('Café Estación');
    expect(cafe.config.diseno.tipo).toBe('arbol');
    expect(cafe.config.calendario.unlockMode).toBe('fecha');
    expect(cafe.config.tema).toBe('polar');
    expect(aviento.config.tema).toBe('clasico');
    expect(cafe.config.tema).not.toEqual(aviento.config.tema);
    expect(cafe.config.dias[1].titulo).toContain('Café');
  });

  it('keeps rejecting unknown slugs', async () => {
    await expect(new MockCampaignApi().getBySlug('nope')).rejects.toBeInstanceOf(CampaignNotFoundError);
  });

  it('applies constructor overrides only to aviento', async () => {
    const api = new MockCampaignApi({ negocio: { nombre: 'Nombre Override' } });
    expect((await api.getBySlug('aviento')).config.negocio.nombre).toBe('Nombre Override');
    expect((await api.getBySlug('estacion-cafe')).config.negocio.nombre).toBe('Café Estación');
  });
});
