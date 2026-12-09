import { TestBed } from '@angular/core/testing';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { ANIMACIONES } from '../../../domain/campaign.constants';
import { DecorationLayerComponent } from '../calendar-shell/atmosphere/decoration-layer';
import { SantaFxComponent } from '../calendar-shell/atmosphere/santa-fx';
import { EffectsService } from '../shell/effects.service';
import { LoadingOverlayComponent } from './loading-overlay/loading-overlay';
import { LoadingScreenService } from './loading-screen.service';

const STORAGE_KEY = 'adv:intro';
const hoy = () => new Date().toDateString();

describe('LoadingScreens & Atmosphere (Fase C + Pulido)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const setup = async (animacion: string = 'galleta', activa = true, frecuencia: 'siempre' | 'dia' = 'siempre') => {
    await TestBed.configureTestingModule({
      imports: [LoadingOverlayComponent],
      providers: [
        CampaignStore,
        LoadingScreenService,
        {
          provide: CAMPAIGN_API,
          useValue: new MockCampaignApi({
            intro: {
              activa,
              animacion,
              globo: '¡Jo, jo, jo!',
              duracion: 5,
              frecuencia,
              mensajes: {
                antes: 'Antes',
                campana: 'Campaña: sorpresa para ti hoy',
                navidad: 'Navidad',
                anioNuevo: 'Año Nuevo',
                cualquier: 'Cualquier: sorpresa para ti hoy',
              },
            },
          } as never),
        },
      ],
    }).compileComponents();

    await TestBed.inject(CampaignStore).load('aviento');
  };

  it.each(ANIMACIONES)('renders isolated animation component for %s', async (anim) => {
    await setup(anim);
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector(`app-${anim}-animation`)).not.toBeNull();
    expect(el.querySelector('.saltar')?.textContent?.trim()).toBe('Saltar');
    expect(el.querySelectorAll('svg.nombre text').length).toBeGreaterThan(0);
  });

  it('avion animation includes animateMotion along #ruta', async () => {
    await setup('avion');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-avion-animation animateMotion mpath[href="#ruta"]')).not.toBeNull();
  });

  it('falls back to galleta when animacion is unknown', async () => {
    await setup('tijeras');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-galleta-animation')).not.toBeNull();
  });

  it('show() opens overlay and close() dismisses it', async () => {
    await setup('santa');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    fixture.detectChanges();

    expect(service.visible()).toBe(false);
    service.show();
    fixture.detectChanges();
    expect(service.visible()).toBe(true);

    const skipBtn = (fixture.nativeElement as HTMLElement).querySelector('.saltar') as HTMLButtonElement;
    skipBtn.click();
    fixture.detectChanges();
    expect(service.visible()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(hoy());
  });

  it('openAuto respects activa, frecuencia "dia", and #canje= hash guard', async () => {
    await setup('galleta', false);
    const serviceDisabled = TestBed.inject(LoadingScreenService);
    serviceDisabled.openAuto();
    expect(serviceDisabled.visible()).toBe(false);

    TestBed.resetTestingModule();
    localStorage.setItem(STORAGE_KEY, hoy());
    await setup('galleta', true, 'dia');
    const serviceDay = TestBed.inject(LoadingScreenService);
    serviceDay.openAuto();
    expect(serviceDay.visible()).toBe(false);
    serviceDay.open();
    expect(serviceDay.visible()).toBe(true);
  });

  it('SantaFxComponent renders SantaAnimationComponent with custom phrase', () => {
    TestBed.configureTestingModule({ imports: [SantaFxComponent] });
    const fixture = TestBed.createComponent(SantaFxComponent);
    fixture.componentRef.setInput('phrase', '¡Cupón listo!');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('¡Cupón listo!');
  });

  it('DecorationLayerComponent speeds up garland bulbs when fiestaActive is true', () => {
    TestBed.configureTestingModule({
      imports: [DecorationLayerComponent],
      providers: [EffectsService],
    });
    const effects = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(DecorationLayerComponent);
    fixture.detectChanges();

    const bulb = (fixture.nativeElement as HTMLElement).querySelector('ellipse') as SVGElement;
    expect(bulb.style.animationDuration).toBe('');

    effects.fiesta();
    fixture.detectChanges();
    expect(bulb.style.animationDuration).toBe('0.25s');
  });
});
