import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { Home } from './home';

describe('Home', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        CampaignStore,
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
        provideRouter([]),
      ],
    }).compileComponents();

    await TestBed.inject(CampaignStore).load('aviento');
  });

  it('renders the campaign title, business name and date range', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Calendario de Adviento');
    expect(text).toContain('Peluquería Estilo Norte');
    expect(text).toContain('Del 1 de diciembre al 24 de diciembre');
  });

  it('links the call to action to the calendar route', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    const cta = (fixture.nativeElement as HTMLElement).querySelector('a.btn');
    expect(cta?.textContent).toContain('Abrir mi calendario');
    expect(cta?.getAttribute('href')).toBe('/calendario');
  });
});
