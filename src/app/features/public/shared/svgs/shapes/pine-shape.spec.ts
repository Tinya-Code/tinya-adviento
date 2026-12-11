import { TestBed } from '@angular/core/testing';
import { PineShapeComponent, pineNeedles } from './pine-shape';

describe('PineShapeComponent (port of the prototype `rama()`)', () => {
  it('builds 18 parametric needles: 9 branch nodes × 2 sides', () => {
    const needles = pineNeedles();

    expect(needles).toHaveLength(18);
    for (const needle of needles) expect(needle.ry).toBe(6.5);

    expect(needles[0].rx).toBeCloseTo(24.4, 5);
    expect(needles[17].rx).toBeCloseTo(11.6, 5);

    // rx shrinks by 1.6 per node and both needles of a node share it
    // (needles are pushed as [nodeLeft, nodeRight] pairs).
    for (let i = 0; i < needles.length; i += 2) {
      expect(needles[i].rx).toBeCloseTo(needles[i + 1].rx, 5);
      if (i >= 2) expect(needles[i].rx).toBeCloseTo(needles[i - 2].rx - 1.6, 5);
    }
  });

  it('alternates the prototype greens node by node', () => {
    const fills = pineNeedles().map((needle) => needle.fill);

    expect(fills.slice(0, 4)).toEqual(['#2f8f5b', '#1f6b45', '#1f6b45', '#2f8f5b']);
    expect(new Set(fills)).toEqual(new Set(['#2f8f5b', '#1f6b45']));
  });

  it('rotates each needle around its node and pushes it outward', () => {
    for (const needle of pineNeedles()) {
      expect(needle.transform).toMatch(
        /^rotate\(-?\d+ \d+(?:\.\d+)? \d+(?:\.\d+)?\) translate\([\d.]+ 0\)$/,
      );
      const push = Number(/translate\(([\d.]+) 0\)/.exec(needle.transform)?.[1]);
      expect(push).toBeCloseTo(needle.rx * 0.8, 5);
    }
  });

  it('renders one branch per side, mirrored on the right', () => {
    TestBed.configureTestingModule({ imports: [PineShapeComponent] });

    const left = TestBed.createComponent(PineShapeComponent);
    left.componentRef.setInput('side', 'left');
    left.detectChanges();
    const leftSvg = (left.nativeElement as Element).querySelector('svg') as SVGElement;

    expect(leftSvg.getAttribute('class')).toContain('left-[-1%]');
    expect(leftSvg.getAttribute('data-shape')).toBe('rama');
    expect(leftSvg.getAttribute('class')).toContain('pointer-events-auto');
    expect(leftSvg.querySelectorAll('ellipse').length).toBe(18);

    const right = TestBed.createComponent(PineShapeComponent);
    right.componentRef.setInput('side', 'right');
    right.detectChanges();
    const rightSvg = (right.nativeElement as Element).querySelector('svg') as SVGElement;

    expect(rightSvg.getAttribute('class')).toContain('-scale-x-100');
  });
});
