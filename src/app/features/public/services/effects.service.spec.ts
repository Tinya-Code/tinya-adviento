import { TestBed } from '@angular/core/testing';
import type { DayType } from '../../../domain/campaign.types';
import { EffectsService } from './effects.service';
import { EffectsLayerComponent } from '../components/effects-layer';

const makeMatchMedia = (matches: boolean) =>
  (({
    matches,
    media: '',
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  } as unknown) as MediaQueryList);

describe('EffectsService', () => {
  const originalMatchMedia = window.matchMedia;

  const setReduced = (reduced: boolean) => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: () => makeMatchMedia(reduced),
    });
  };

  const restoreMatchMedia = () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: originalMatchMedia,
    });
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    setReduced(false);
    TestBed.configureTestingModule({
      providers: [EffectsService],
      imports: [EffectsLayerComponent],
    });
  });

  afterEach(() => {
    restoreMatchMedia();
  });

  it('dia("cupon") produces at least one visible effect in the layer', () => {
    const service = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(EffectsLayerComponent);
    fixture.detectChanges();
    service.dia('cupon');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.fx-confeti').length).toBeGreaterThan(0);
    expect(el.querySelectorAll('.fx-santa').length).toBe(1);
  });

  it('renders something visible for every DayType', () => {
    const service = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(EffectsLayerComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const types: DayType[] = ['cupon', 'mensaje', 'enlace', 'video'];
    for (const tipo of types) {
      const before = el.querySelectorAll('[class^="fx-"]').length;
      service.dia(tipo);
      fixture.detectChanges();
      expect(
        el.querySelectorAll('[class^="fx-"]').length,
        `effect for ${tipo}`,
      ).toBeGreaterThan(before);
    }
  });

  it('clamps the aviso bubble inside the viewport like the spec', () => {
    const service = TestBed.inject(EffectsService);

    service.aviso('cerca del borde', 10, 10);
    const near = service.effects().find((e) => e.kind === 'aviso' && e.texto === 'cerca del borde');
    expect(near?.x).toBe(120); // min(x, 120)
    expect(near?.y).toBe(70); // max(y, 70)

    service.aviso('fuera de pantalla', window.innerWidth + 500, 1000);
    const far = service.effects().find((e) => e.kind === 'aviso' && e.texto === 'fuera de pantalla');
    expect(far?.x).toBe(window.innerWidth - 120); // min(x, innerWidth - 120)
  });

  it('repeated calls do not leak (bounded list)', () => {
    const service = TestBed.inject(EffectsService);
    for (let i = 0; i < 300; i++) service.dia('cupon');
    expect(service.effects().length).toBeLessThanOrEqual(200);
  });

  it('stays inert with prefers-reduced-motion: reduce', () => {
    setReduced(true);
    const service = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(EffectsLayerComponent);
    fixture.detectChanges();
    service.dia('cupon');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('[class^="fx-"]').length).toBe(0);
    expect(service.effects().length).toBe(0);
  });
});
