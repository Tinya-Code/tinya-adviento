import { TestBed } from '@angular/core/testing';
import { CalendarStore } from './calendar.store';
import { CampaignStore } from './campaign.store';
import { CAMPAIGN_API } from '../tokens';
import { MockCampaignApi } from '../../data/mocks/mock-campaign-api';

describe('CalendarStore', () => {
  const setup = (api = new MockCampaignApi()) => {
    TestBed.configureTestingModule({
      providers: [
        CampaignStore,
        CalendarStore,
        { provide: CAMPAIGN_API, useValue: api },
      ],
    });
    return {
      campaign: TestBed.inject(CampaignStore),
      calendar: TestBed.inject(CalendarStore),
    };
  };

  const fechaApi = () =>
    new MockCampaignApi({ calendario: { unlockMode: 'fecha' } });

  it('lists one day per configured campaign day', async () => {
    const { campaign, calendar } = setup();
    await campaign.load('aviento');

    expect(calendar.dias()).toHaveLength(12);
    expect(calendar.dias()[0]).toBe(1);
    expect(calendar.dias()[11]).toBe(12);
  });

  it('locks future days with the shipped advent seed (follows the date)', async () => {
    const { campaign, calendar } = setup();
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 22));

    expect(calendar.estado(15)).toBe('bloqueada');
    expect(calendar.glifo(15)).toBe('🔒');
    expect(calendar.estado(10)).toBe('libre');
    expect(calendar.disponibles()).toHaveLength(10);
  });

  it('unlocks every day when the campaign says so', async () => {
    const { campaign, calendar } = setup(
      new MockCampaignApi({ calendario: { unlockMode: 'todo' } }),
    );
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 15));

    expect(calendar.disponibles()).toHaveLength(12);
    expect(calendar.estado(12)).toBe('libre');
    // "todo" mode has no "today" cell: the whole calendar is open.
    expect(calendar.esHoy(3)).toBe(false);
  });

  it('locks days after the current date when the campaign follows the date', async () => {
    const { campaign, calendar } = setup(fechaApi());
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 15));

    expect(calendar.disponibles()).toEqual([1, 2, 3]);
    expect(calendar.estado(4)).toBe('bloqueada');
    expect(calendar.estado(2)).toBe('libre');
  });

  it('marks the current day as today when it follows the date', async () => {
    const { campaign, calendar } = setup(fechaApi());
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 15));

    expect(calendar.esHoy(3)).toBe(true);
    expect(calendar.esHoy(2)).toBe(false);
  });

  it('opens an available day through the campaign API', async () => {
    const { campaign, calendar } = setup();
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 20));

    await calendar.abrir(5);

    expect(calendar.abiertos()).toContain(5);
    expect(calendar.estado(5)).toBe('abierta');
    expect(calendar.glifo(5)).not.toBe('🎁');
  });

  it('shows the campaign icon on free days and a lock on locked ones', async () => {
    const { campaign, calendar } = setup(fechaApi());
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 20));

    expect(calendar.glifo(5)).toBe('🎁');
    expect(calendar.glifo(12)).toBe('🔒');
  });

  it('refuses to open a locked day', async () => {
    const { campaign, calendar } = setup(fechaApi());
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 15));

    await calendar.abrir(20);

    expect(calendar.abiertos()).toEqual([]);
    expect(calendar.estado(20)).toBe('bloqueada');
  });

  it('keeps opening idempotent', async () => {
    const { campaign, calendar } = setup();
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 20));

    await calendar.abrir(5);
    await calendar.abrir(5);

    expect(calendar.abiertos()).toEqual([5]);
  });

  it('counts opened days among the available ones', async () => {
    const { campaign, calendar } = setup(fechaApi());
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 11, 15));

    expect(calendar.contador()).toBe('Abriste 0 de 3 disponibles');

    await calendar.abrir(1);
    expect(calendar.contador()).toBe('Abriste 1 de 3 disponibles');
  });

  it('announces the start date when no day is available yet', async () => {
    const { campaign, calendar } = setup(fechaApi());
    await campaign.load('aviento');
    campaign.setToday(new Date(2026, 10, 20));

    expect(calendar.contador()).toBe('Empieza el 13 de diciembre');
  });
});
