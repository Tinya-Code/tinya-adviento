import { TestBed } from '@angular/core/testing';
import { ArbolAnimationComponent } from './arbol-animation';

describe('ArbolAnimationComponent (port of `tpl-anim-arbol`)', () => {
  const render = () => {
    TestBed.configureTestingModule({ imports: [ArbolAnimationComponent] });
    const fixture = TestBed.createComponent(ArbolAnimationComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('keeps the prototype viewBox so the snowy base is not clipped', () => {
    const svg = render().querySelector('svg') as SVGElement;

    expect(svg.getAttribute('viewBox')).toBe('0 0 200 210');
  });

  it('draws the pine strokes with the prototype dash array', () => {
    const pines = Array.from(render().querySelectorAll('path.animate-pino'));

    expect(pines).toHaveLength(3);
    for (const path of pines) expect(path.getAttribute('class')).toContain('[stroke-dasharray:700]');
  });

  it('does not borrow the business-name class nor claim role="img"', () => {
    const svg = render().querySelector('svg') as SVGElement;

    expect(svg.getAttribute('class')).not.toContain('nombre');
    expect(svg.getAttribute('role')).toBeNull();
    expect(svg.getAttribute('aria-hidden')).toBeNull();
  });

  it('renders the 17 prototype bulbs plus the star and both gifts', () => {
    const root = render();

    expect(root.querySelectorAll('.bulbos > g').length).toBe(17);
    expect(root.querySelector('[d^="M100 3 L106 16"]')).not.toBeNull();
    expect(root.querySelector('rect[x="26"][y="178"]')).not.toBeNull();
    expect(root.querySelector('rect[x="150"][y="180"]')).not.toBeNull();
  });
});
