import { TestBed } from '@angular/core/testing';
import { EffectsService } from './effects.service';
import { SnowmanComponent } from './snowman';

/** The five phrases `Casa.iniciar` picks at random for `#muneco`. */
const FRASES = [
  '¡Jo jo jo! ❄️',
  '¡Qué frío! 🥶',
  '¿Tienes una zanahoria? 🥕',
  '¡Feliz Navidad! 🎄',
  '¡No me derritas! ☃️',
];

describe('SnowmanComponent (port of `#muneco`)', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [SnowmanComponent],
      providers: [EffectsService],
    });
    const effects = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(SnowmanComponent);
    fixture.detectChanges();
    return { effects, root: fixture.nativeElement as HTMLElement };
  };

  const key = (root: HTMLElement, k: string) =>
    root.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

  it('is a focusable button that keeps the prototype accessible name', () => {
    const { root } = setup();

    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('aria-label')).toBe('Muñeco de nieve');
    expect(root.className).toContain('cursor-pointer');
  });

  it('answers a click with snow confetti and one of the prototype phrases', () => {
    const { effects, root } = setup();

    root.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const confeti = effects.effects().filter((e) => e.kind === 'confeti');
    expect(confeti).toHaveLength(12);
    expect(confeti[0].emojis).toEqual(['❄️']);
    expect(FRASES).toContain(effects.effects().find((e) => e.kind === 'aviso')?.texto);
  });

  it('jumps the hat with the Web Animations API when it is available', () => {
    const { root } = setup();
    const gorro = root.querySelector('.gorro') as SVGElement;
    let jumps = 0;
    (gorro as unknown as { animate: () => void }).animate = () => {
      jumps++;
    };

    root.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(jumps).toBe(1);
  });

  it('answers Enter and Space like a button', () => {
    const { effects, root } = setup();

    key(root, 'Enter');
    expect(effects.effects().length).toBeGreaterThan(0);

    const afterEnter = effects.effects().length;
    key(root, ' ');
    expect(effects.effects().length).toBeGreaterThan(afterEnter);
  });

  it('ignores every other key', () => {
    const { effects, root } = setup();

    key(root, 'a');

    expect(effects.effects()).toHaveLength(0);
  });
});
