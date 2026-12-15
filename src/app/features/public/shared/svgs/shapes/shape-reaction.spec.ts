import { TestBed } from '@angular/core/testing';
import { EffectsService } from '../../../services/effects.service';
import { DecorationLayerComponent } from '../../../components/decoration-layer';
import { TinyaCreditSignComponent } from '../../../components/tinya-credit-sign';
import { SHAPE_REACTIONS, reaccionar, wobble } from './shape-reaction';

const setup = () => {
  TestBed.configureTestingModule({
    imports: [DecorationLayerComponent],
    providers: [EffectsService],
  });
  const effects = TestBed.inject(EffectsService);
  const fixture = TestBed.createComponent(DecorationLayerComponent);
  fixture.detectChanges();
  return { effects, root: fixture.nativeElement as HTMLElement };
};

const tap = (el: Element | null) =>
  el?.dispatchEvent(new MouseEvent('click', { bubbles: true }));

const kinds = (effects: EffectsService) => effects.effects().map((e) => e.kind);

describe('shape reactions (port of `Deco.tocar`)', () => {
  it('declares a reaction for every interactive decoration of the spec', () => {
    expect(Object.keys(SHAPE_REACTIONS).sort()).toEqual(
      ['baston', 'bola', 'bola2', 'media', 'muerdago', 'rama', 'regalo', 'regalo2'].sort(),
    );
  });

  it('keeps the messages and emojis of the spec', () => {
    expect(SHAPE_REACTIONS['muerdago'].mensaje).toBe('💋 ¡Bajo el muérdago… un beso!');
    expect(SHAPE_REACTIONS['muerdago'].emojis).toEqual(['💋', '❤️', '💕']);
    expect(SHAPE_REACTIONS['regalo'].santa).toBe(true);
    expect(SHAPE_REACTIONS['regalo2'].santa).toBe(true);
    expect(SHAPE_REACTIONS['rama'].emojis).toEqual(['❄️']);
    expect(SHAPE_REACTIONS['media'].mensaje).toBe('🧦 ¡Cae un dulce!');
  });

  it('emits confetti and an aviso when a decoration is tapped', () => {
    const { effects } = setup();

    reaccionar('bola', null, effects);

    expect(kinds(effects)).toContain('confeti');
    expect(kinds(effects)).toContain('aviso');
    expect(effects.effects().find((e) => e.kind === 'aviso')?.texto).toBe('✨ ¡Qué brillo!');
  });

  it('brings Santa instead of a bubble for the gifts', () => {
    const { effects } = setup();

    reaccionar('regalo', null, effects);

    expect(kinds(effects)).toContain('santa');
    expect(kinds(effects)).not.toContain('aviso');
    expect(effects.effects().find((e) => e.kind === 'santa')?.texto).toBe('🎁 ¡Un regalito!');
  });

  it('anchors the bubble at the top of the shape and the confetti at its centre', () => {
    const { effects } = setup();
    const el = document.createElement('div');
    el.getBoundingClientRect = () =>
      ({ left: 100, top: 200, width: 40, height: 60, right: 140, bottom: 260, x: 100, y: 200, toJSON: () => ({}) }) as DOMRect;

    reaccionar('bola', el, effects);

    const aviso = effects.effects().find((e) => e.kind === 'aviso');
    expect(aviso?.x).toBe(120); // rect.left + rect.width / 2
    expect(aviso?.y).toBe(194); // rect.top - 6 (spec: r.top-6, never the centre)
    const confeti = effects.effects().find((e) => e.kind === 'confeti');
    expect(confeti?.x).toBe(120);
    expect(confeti?.y).toBe(230); // rect.top + rect.height / 2
  });

  it('brings Santa without the click coordinates (spec: Efectos.santa(frase))', () => {
    const { effects } = setup();

    reaccionar('regalo2', null, effects);

    const santa = effects.effects().find((e) => e.kind === 'santa');
    expect(santa?.texto).toBe('🎁 ¡Sorpresa!');
    expect(santa?.x).toBeUndefined();
    expect(santa?.y).toBeUndefined();
  });

  it('wobbles the tapped shape for 500ms when the Web Animations API exists', () => {
    const el = document.createElement('div');
    expect(() => wobble(el)).not.toThrow();

    let options: unknown;
    (el as unknown as { animate: (frames: unknown, opts: unknown) => void }).animate = (
      _frames,
      opts,
    ) => {
      options = opts;
    };

    wobble(el);
    expect(options).toEqual({ duration: 500 });
  });

  it('reacts to a tap on a decoration inside the layer', () => {
    const { effects, root } = setup();

    tap(root.querySelector('[data-shape="muerdago"]'));

    expect(kinds(effects)).toContain('confeti');
    expect(effects.effects().find((e) => e.kind === 'aviso')?.texto).toBe(
      '💋 ¡Bajo el muérdago… un beso!',
    );
  });

  it('brings Santa for a gift tapped inside the footer', () => {
    TestBed.configureTestingModule({
      imports: [TinyaCreditSignComponent],
      providers: [EffectsService],
    });
    const effects = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(TinyaCreditSignComponent);
    fixture.detectChanges();

    tap((fixture.nativeElement as HTMLElement).querySelector('[data-shape="regalo2"]'));

    expect(kinds(effects)).toContain('santa');
    expect(effects.effects().find((e) => e.kind === 'santa')?.texto).toBe('🎁 ¡Sorpresa!');
  });

  it('throws a party when a garland bulb is tapped', () => {
    const { effects, root } = setup();

    tap(root.querySelector('[data-bulbo]'));

    expect(effects.fiestaMode()).toBe(true);
    expect(effects.effects().find((e) => e.kind === 'aviso')?.texto).toBe('💡 ¡Modo fiesta!');
  });

  it('marks shapes and bulbs as pointer targets, the layer stays inert', () => {
    const { root } = setup();
    const shapes = Array.from(root.querySelectorAll('svg[data-shape]'));
    const bulbs = Array.from(root.querySelectorAll('[data-bulbo]'));

    expect(shapes.length).toBeGreaterThan(0);
    expect(bulbs.length).toBeGreaterThan(0);
    for (const el of [...shapes, ...bulbs]) {
      expect(el.getAttribute('class')).toContain('cursor-pointer');
      expect(el.getAttribute('class')).toContain('pointer-events-auto');
    }
    expect(root.firstElementChild?.getAttribute('class')).toContain('pointer-events-none');
  });

  it('ignores taps on the garland strand and on bare layer space', () => {
    const { effects, root } = setup();
    const baseline = effects.effects().length;

    tap(root.querySelector('svg:not([data-shape]) path'));
    tap(root.firstElementChild);

    expect(effects.effects().length).toBe(baseline);
    expect(effects.fiestaMode()).toBe(false);
  });
});
