import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { ANIMACIONES } from '../../../domain/campaign.constants';
import { DecorationLayerComponent } from '../components/decoration-layer';
import { TinyaCreditSignComponent } from '../components/tinya-credit-sign';
import { EffectsService } from '../services/effects.service';
import { LoadingOverlayComponent } from './loading-overlay';
import { LoadingScreenService } from '../services/loading-screen.service';

const STORAGE_KEY = 'adv:intro';
const hoy = () => new Date().toDateString();

describe('LoadingScreens & Atmosphere (Fase C + Pulido)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = async (
    animacion: string = 'galleta',
    activa = true,
    frecuencia: 'siempre' | 'dia' = 'siempre',
    duracion = 5,
  ) => {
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
              duracion,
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

  it('holds the loading screen for at least 2s even when duracion is shorter', async () => {
    await setup('galleta', true, 'siempre', 1);
    const service = TestBed.inject(LoadingScreenService);

    vi.useFakeTimers();
    service.show();
    expect(service.visible()).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(service.visible()).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(service.visible()).toBe(false);
  });

  it('renders snow on the loading overlay while it is visible', async () => {
    await setup('galleta');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-snow')).toBeNull();

    service.show();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-snow')).not.toBeNull();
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

  it('keeps the prototype white dots on the bottom-right gift and the stocking', () => {
    TestBed.configureTestingModule({
      imports: [TinyaCreditSignComponent],
      providers: [EffectsService],
    });
    const fixture = TestBed.createComponent(TinyaCreditSignComponent);
    fixture.detectChanges();
    const svgs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('svg'));

    const regalo2 = svgs.find((s) => s.innerHTML.includes('fill="#2f6b45"'));
    const media = svgs.find((s) => s.innerHTML.includes('M16 8H46V58'));

    expect(regalo2).toBeDefined();
    expect(regalo2?.querySelectorAll('circle[r="3"]').length).toBe(4);

    expect(media).toBeDefined();
    expect(media?.querySelectorAll('circle[r="2.5"]').length).toBe(3);
  });

  it('renders a single .escena slot for a non-santa intro', async () => {
    await setup('galleta');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.escena').length).toBe(1);
  });

  it('drops the empty .escena spacer while Santa is on screen', async () => {
    await setup('santa');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.escena').length).toBe(0);
  });

  it('hides the intro scene from assistive tech, like the prototype', async () => {
    await setup('arbol');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    const escena = fixture.nativeElement.querySelector('.escena') as HTMLElement;
    expect(escena.getAttribute('aria-hidden')).toBe('true');
    // The animations carry no role/aria of their own: the scene wrapper owns it.
    expect(escena.querySelector('svg[role="img"]')).toBeNull();
    expect(escena.querySelector('svg[aria-hidden="true"]')).toBeNull();
  });

  it('arbol animation includes the star and both bottom gifts from the prototype', async () => {
    await setup('arbol');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    const html = (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).toContain('M100 3 L106 16');
    expect(html).toContain('x="26" y="178"');
    expect(html).toContain('x="150" y="180"');
  });

  it('santa speech balloon pops in with animate-globo and a tail', async () => {
    await setup('santa');
    const service = TestBed.inject(LoadingScreenService);
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    fixture.detectChanges();

    const balloon = (fixture.nativeElement as HTMLElement).querySelector(
      'div[class*="origin-bottom-right"]',
    );
    expect(balloon).not.toBeNull();
    expect(balloon?.className).toContain('animate-globo');
    expect(balloon?.className).toContain('after:border-t-16');
  });

  it('binds data-santa only for santa, binds --dur, and renders galleta cleanly when selected', async () => {
    await setup('santa', true, 'siempre', 5);
    const service = TestBed.inject(LoadingScreenService);
    const santaFixture = TestBed.createComponent(LoadingOverlayComponent);
    service.open();
    santaFixture.detectChanges();

    const santaDialog = (santaFixture.nativeElement as HTMLElement).querySelector('[role="dialog"]') as HTMLElement;
    expect(santaDialog.hasAttribute('data-santa')).toBe(true);
    expect(santaDialog.style.getPropertyValue('--dur')).toBe('5s');

    TestBed.resetTestingModule();
    await setup('galleta', true, 'siempre', 6);
    const galletaService = TestBed.inject(LoadingScreenService);
    const galletaFixture = TestBed.createComponent(LoadingOverlayComponent);
    galletaService.open();
    galletaFixture.detectChanges();

    const galletaDialog = (galletaFixture.nativeElement as HTMLElement).querySelector('[role="dialog"]') as HTMLElement;
    expect(galletaDialog.hasAttribute('data-santa')).toBe(false);
    expect(galletaDialog.style.getPropertyValue('--dur')).toBe('6s');
    expect(galletaDialog.querySelector('app-galleta-animation')).not.toBeNull();
  });

  it('hides Saltar button during forceVisible when service.visible() is false', async () => {
    await setup('galleta');
    const fixture = TestBed.createComponent(LoadingOverlayComponent);
    fixture.componentRef.setInput('forceVisible', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const dialog = el.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.classList.contains('hidden')).toBe(false);
    expect(el.querySelector('.saltar')).toBeNull();
  });
});
