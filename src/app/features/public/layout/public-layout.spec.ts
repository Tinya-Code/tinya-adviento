import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { SNOW_DEFAULT } from '../../../domain/campaign.constants';
import { PublicLayoutComponent } from './public-layout';

describe('PublicLayoutComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [PublicLayoutComponent],
      providers: [
        CampaignStore,
        CalendarStore,
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
        provideRouter([{ path: 'c/:slug', component: PublicLayoutComponent }]),
      ],
    }).compileComponents();
  };

  it('mounts the shell decorations and the loaded campaign chrome', async () => {
    await setup();
    const harness = await RouterTestingHarness.create('/c/aviento');
    const root = harness.routeDebugElement?.nativeElement as HTMLElement;
    // The campaign arrives through an async `resource()`; give it a bounded
    // number of ticks to settle before asserting the loaded chrome.
    for (let i = 0; i < 40 && !root.querySelector('header'); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      harness.detectChanges();
    }

    expect(root.querySelector('app-snow')).not.toBeNull();
    expect(root.querySelector('app-guirnalda')).not.toBeNull();
    expect(root.querySelector('app-effects-layer')).not.toBeNull();
    expect(root.querySelector('app-loading-overlay')).not.toBeNull();
    expect(root.querySelector('header')).not.toBeNull();
    expect(root.querySelector('app-calendar-actions')).not.toBeNull();
    expect(root.querySelector('app-tinya-credit-sign')).not.toBeNull();
  });

  it('falls back to the default snow when the campaign carries no nieve block', async () => {
    // adviento-config-cleanup S1: el config de campaña ya no trae `nieve`
    // (ni la API lo sirve), así que el layout usa siempre SNOW_DEFAULT.
    await setup();
    const harness = await RouterTestingHarness.create('/c/aviento');
    const root = harness.routeDebugElement?.nativeElement as HTMLElement;
    for (let i = 0; i < 40 && !root.querySelector('header'); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      harness.detectChanges();
    }

    const component = harness.routeDebugElement
      ?.componentInstance as PublicLayoutComponent;
    expect(component.snowConfig()).toEqual(SNOW_DEFAULT);
  });

  it('shows the not-found state for an unknown slug', async () => {
    await setup();
    TestBed.overrideProvider(CAMPAIGN_API, {
      useValue: {
        getBySlug: () => Promise.reject(new Error('not found')),
        openDay: () => Promise.resolve([]),
      },
    });
    const fixture = TestBed.createComponent(PublicLayoutComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Campaña no encontrada');
  });

  it('reuses a campaign already loaded in CampaignStore without calling getBySlug twice', async () => {
    const mockApi = new MockCampaignApi();
    const getBySlugSpy = vi.spyOn(mockApi, 'getBySlug');
    await TestBed.configureTestingModule({
      imports: [PublicLayoutComponent],
      providers: [
        CampaignStore,
        CalendarStore,
        { provide: CAMPAIGN_API, useValue: mockApi },
        provideRouter([{ path: 'c/:slug', component: PublicLayoutComponent }]),
      ],
    }).compileComponents();

    await TestBed.inject(CampaignStore).load('aviento');
    expect(getBySlugSpy).toHaveBeenCalledTimes(1);

    const harness = await RouterTestingHarness.create('/c/aviento');
    const root = harness.routeDebugElement?.nativeElement as HTMLElement;
    for (let i = 0; i < 20 && !root.querySelector('header'); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      harness.detectChanges();
    }

    expect(root.querySelector('header')).not.toBeNull();
    expect(getBySlugSpy).toHaveBeenCalledTimes(1);
  });

  it('normalizes an unknown tema or missing pagina/negocio without throwing', async () => {
    await TestBed.configureTestingModule({
      imports: [PublicLayoutComponent],
      providers: [
        CampaignStore,
        CalendarStore,
        {
          provide: CAMPAIGN_API,
          useValue: {
            getBySlug: async () => ({
              id: 'c_partial',
              slug: 'parcial',
              status: 'live' as const,
              config: {
                tema: 'desconocido',
                calendario: { totalDias: 7, fechaInicio: '2026-12-18' },
                dias: {},
              } as never,
              openedDays: [],
            }),
            openDay: async () => [],
          },
        },
        provideRouter([{ path: 'c/:slug', component: PublicLayoutComponent }]),
      ],
    }).compileComponents();

    const harness = await RouterTestingHarness.create('/c/parcial');
    const root = harness.routeDebugElement?.nativeElement as HTMLElement;
    for (let i = 0; i < 40 && !root.querySelector('header'); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      harness.detectChanges();
    }

    const store = TestBed.inject(CampaignStore);
    expect(store.colores()?.primario).toBeDefined();
    expect(root.querySelector('header')).not.toBeNull();
    expect(root.textContent).toContain('Calendario de Adviento');
  });
});
