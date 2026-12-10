import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { HouseFooterComponent } from './house-footer';

describe('HouseFooterComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [HouseFooterComponent],
      providers: [
        CampaignStore,
        provideRouter([]),
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
      ],
    }).compileComponents();
    await TestBed.inject(CampaignStore).load('aviento');
  };

  it('renders the business sign', async () => {
    await setup();
    const fixture = TestBed.createComponent(HouseFooterComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('Peluquería Estilo Norte');
    expect(text).toContain('✂️');
  });

  it('renders no redes links, address chip or pagina.pie (removed from the footer)', async () => {
    await setup();
    const fixture = TestBed.createComponent(HouseFooterComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('a[href]')).toHaveLength(0);
    const text = el.textContent ?? '';
    expect(text).not.toContain('Promociones sujetas a las condiciones de cada cupón.');
    expect(text).not.toContain('📮');
  });
});
