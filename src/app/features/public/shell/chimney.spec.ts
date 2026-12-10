import { TestBed } from '@angular/core/testing';
import { ChimneyComponent } from './chimney';
import { EffectsService } from './effects.service';

describe('ChimneyComponent (port of `#chimenea-click`)', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [ChimneyComponent],
      providers: [EffectsService],
    });
    const effects = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(ChimneyComponent);
    fixture.detectChanges();
    return { effects, root: fixture.nativeElement as HTMLElement };
  };

  const key = (root: HTMLElement, k: string) =>
    root.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

  it('is a focusable button labelled Chimenea', () => {
    const { root } = setup();

    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('aria-label')).toBe('Chimenea');
  });

  it('lights up with smoke confetti and its message on click', () => {
    const { effects, root } = setup();

    root.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const confeti = effects.effects().filter((e) => e.kind === 'confeti');
    expect(confeti).toHaveLength(10);
    // One particle per emoji, cycling through the set.
    expect(new Set(confeti.flatMap((e) => e.emojis ?? []))).toEqual(
      new Set(['💨', '☁️', '✨']),
    );
    expect(effects.effects().find((e) => e.kind === 'aviso')?.texto).toBe(
      '🔥 ¡Se enciende la chimenea!',
    );
  });

  it('answers Enter and Space like a button, other keys do nothing', () => {
    const { effects, root } = setup();

    key(root, 'a');
    expect(effects.effects()).toHaveLength(0);

    key(root, 'Enter');
    expect(effects.effects().length).toBeGreaterThan(0);

    const afterEnter = effects.effects().length;
    key(root, ' ');
    expect(effects.effects().length).toBeGreaterThan(afterEnter);
  });
});
