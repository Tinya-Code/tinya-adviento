import { TestBed } from '@angular/core/testing';
import { EffectsLayerComponent } from './effects-layer';
import { EffectsService } from '../services/effects.service';

describe('EffectsLayerComponent (spec `#efectos` rendering)', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [EffectsLayerComponent],
      providers: [EffectsService],
    });
    const service = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(EffectsLayerComponent);
    fixture.detectChanges();
    return { service, fixture, root: fixture.nativeElement as HTMLElement };
  };

  it('renders the aviso bubble above its anchor with the spec tail', () => {
    const { service, fixture, root } = setup();

    service.aviso('¡Qué brillo!', 300, 250);
    fixture.detectChanges();

    const bubble = root.querySelector('.fx-aviso') as HTMLElement;
    expect(bubble).not.toBeNull();
    // Spec: -translate-x-1/2 -translate-y-full origin-bottom + white tail.
    expect(bubble.className).toContain('-translate-x-1/2');
    expect(bubble.className).toContain('-translate-y-full');
    expect(bubble.className).toContain('origin-bottom');
    expect(bubble.className).toContain('after:border-t-14');
    expect(bubble.style.left).toBe('300px');
    expect(bubble.style.top).toBe('250px');
  });

  it('renders Santa at its fixed screen position, without click coordinates', () => {
    const { service, fixture, root } = setup();

    service.santa('🎁 ¡Un regalito!');
    fixture.detectChanges();

    const fx = root.querySelector('.fx-santa') as HTMLElement;
    expect(fx).not.toBeNull();
    expect(fx.style.left).toBe('');
    expect(fx.style.top).toBe('');
    expect(root.textContent).toContain('🎁 ¡Un regalito!');
  });

  it('stacks above the coupon modal (spec `#efectos` is a top-layer popover)', () => {
    const { root } = setup();

    // The modal backdrop is z-50 (ui-modal-shell); Santa must render in front
    // of it, mirroring the spec where `#efectos` lives in the popover top layer.
    const z = /z-\[?(\d+)/.exec(root.className)?.[1];
    expect(z).toBeDefined();
    expect(Number(z)).toBeGreaterThan(50);
  });

  it('stays on screen while inner animations run and fades on its own timer', () => {
    const { service, fixture, root } = setup();

    service.santa('¡Jo, jo, jo!');
    fixture.detectChanges();
    const fx = root.querySelector('.fx-santa') as HTMLElement;

    // Bubbled animationend from the inner Santa animation must not close it.
    (fx.firstElementChild as Element).dispatchEvent(new Event('animationend', { bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('.fx-santa')).not.toBeNull();

    fx.dispatchEvent(new Event('animationend', { bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('.fx-santa')).toBeNull();
  });
});
