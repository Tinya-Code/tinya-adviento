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

  it('renders the business name and pagina.pie', async () => {
    await setup();
    const fixture = TestBed.createComponent(HouseFooterComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('Peluquería Estilo Norte');
    expect(text).toContain('Promociones sujetas a las condiciones de cada cupón.');
  });

  it('renders one link per configured network, none for empty/unsafe ones', async () => {
    await setup();
    const fixture = TestBed.createComponent(HouseFooterComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const links = el.querySelectorAll('a[href]');
    // whatsapp + instagram + facebook + tiktok (web is empty → skipped)
    expect(links.length).toBe(4);
    expect([...links].map((a) => a.getAttribute('href'))).toContain(
      'https://wa.me/51000000000',
    );
    // No link for the empty `web` value
    expect([...links].map((a) => a.getAttribute('href'))).not.toContain('');
  });

  it('renders the address chip', async () => {
    await setup();
    const fixture = TestBed.createComponent(HouseFooterComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent ?? '';
    expect(text).toContain('📮 Av. Los Pinos 123');
  });
});
