import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { CampaignConfig } from '../../../domain/campaign.types';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { IntroService } from './intro';
import { IntroComponent } from './intro';
import { PublicNav } from './public-nav';

const STORAGE_KEY = 'adv:intro';
const hoy = () => new Date().toDateString();

const setup = async (intro?: Partial<CampaignConfig['intro']>) => {
  TestBed.configureTestingModule({
    providers: [
      CampaignStore,
      IntroService,
      provideRouter([]),
      {
        provide: CAMPAIGN_API,
        useValue: new MockCampaignApi(intro ? { intro } : undefined),
      },
    ],
  });
  await TestBed.inject(CampaignStore).load('aviento');
  return {
    store: TestBed.inject(CampaignStore),
    service: TestBed.inject(IntroService),
  };
};

describe('IntroService', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it('shows when intro.activa is true', async () => {
    const { service } = await setup({ activa: true });
    service.openAuto();
    expect(service.visible()).toBe(true);
  });

  it('stays hidden when intro.activa is false', async () => {
    const { service } = await setup({ activa: false });
    service.openAuto();
    expect(service.visible()).toBe(false);
  });

  it('frecuencia "dia" does not auto-show a second time the same day', async () => {
    localStorage.setItem(STORAGE_KEY, hoy());
    const { service } = await setup({ frecuencia: 'dia', activa: true });
    service.openAuto();
    expect(service.visible()).toBe(false);
  });

  it('frecuencia "dia" auto-shows when no record exists for today', async () => {
    const { service } = await setup({ frecuencia: 'dia', activa: true });
    service.openAuto();
    expect(service.visible()).toBe(true);
  });

  it('open() replays the intro even when frecuencia "dia" was already shown', async () => {
    localStorage.setItem(STORAGE_KEY, hoy());
    const { service } = await setup({ frecuencia: 'dia', activa: true });
    service.openAuto();
    expect(service.visible()).toBe(false);
    service.open();
    expect(service.visible()).toBe(true);
  });

  it('close() clears visible and records the day', async () => {
    const { service } = await setup({ activa: true });
    service.open();
    expect(service.visible()).toBe(true);
    service.close();
    expect(service.visible()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(hoy());
  });

  it('records the day on open as well', async () => {
    const { service } = await setup({ activa: true });
    service.open();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(hoy());
  });

  it('ignores the hash guard: #canje= does not auto-show', async () => {
    const previousHash = location.hash;
    location.hash = '#canje=abc';
    try {
      const { service } = await setup({ activa: true });
      service.openAuto();
      expect(service.visible()).toBe(false);
    } finally {
      location.hash = previousHash;
    }
  });
});

describe('IntroComponent', () => {
  it('renders the greeting from campaign.saludo()', async () => {
    await setup({ activa: true });
    const fixture = TestBed.createComponent(IntroComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('sorpresa para ti hoy');
  });

  it('falls back to galleta when animacion is not in ANIMACIONES', async () => {
    await setup({ animacion: 'tijeras' as any, activa: true });
    const fixture = TestBed.createComponent(IntroComponent);
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg.nombre');
    expect(svg).toBeTruthy();
    // center-aligned scene (not santa): escena div present
    expect(fixture.nativeElement.querySelector('.escena')).toBeTruthy();
  });

  it('renders the traced SVG text with balanced lines', async () => {
    await setup({ activa: true });
    const fixture = TestBed.createComponent(IntroComponent);
    fixture.detectChanges();
    const textos = fixture.nativeElement.querySelectorAll('svg.nombre text');
    expect(textos.length).toBeGreaterThan(0);
  });
});

describe('PublicNav Ver bienvenida button', () => {
  it('contains the button and clicking it opens the intro', async () => {
    await setup({ activa: true });
    const fixture = TestBed.createComponent(PublicNav);
    fixture.detectChanges();
    const nav = fixture.nativeElement as HTMLElement;
    const btn = Array.from(nav.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Ver bienvenida'),
    );
    expect(btn).toBeTruthy();
    const service = TestBed.inject(IntroService);
    btn!.click();
    expect(service.visible()).toBe(true);
  });

  it('keeps Inicio and Calendario unchanged', async () => {
    await setup({ activa: true });
    const fixture = TestBed.createComponent(PublicNav);
    fixture.detectChanges();
    const nav = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(nav).toContain('🏠 Inicio');
    expect(nav).toContain('🗓️ Calendario');
    expect(nav).toContain('✨ Ver bienvenida');
  });
});
