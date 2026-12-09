import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CalculatorComponent } from './calculator';

describe('CalculatorComponent', () => {
  const setup = async (): Promise<ComponentFixture<CalculatorComponent>> => {
    await TestBed.configureTestingModule({
      imports: [CalculatorComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    return TestBed.createComponent(CalculatorComponent);
  };

  const setInputs = (
    fixture: ComponentFixture<CalculatorComponent>,
    modo: string,
    a: string,
    b: string,
    c?: string,
  ) => {
    const cmp = fixture.componentInstance;
    cmp.modo.set(modo as any);
    cmp.a.set(a);
    cmp.b.set(b);
    if (c !== undefined) {
      cmp.c.set(c);
    }
    fixture.detectChanges();
  };

  const principal = (fixture: ComponentFixture<CalculatorComponent>) =>
    (fixture.nativeElement as HTMLElement).querySelector('[data-ref="principal"]')?.textContent ??
    '';

  const lines = (fixture: ComponentFixture<CalculatorComponent>) =>
    Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[data-ref="lineas"] li'),
    ).map((li) => li.textContent ?? '');

  const panelHidden = (fixture: ComponentFixture<CalculatorComponent>) =>
    !(fixture.nativeElement as HTMLElement)
      .querySelector('[data-ref="resultado"]')
      ?.classList.contains('visible');

  it('final mode: 100/20 → S/ 80.00 + Ahorras S/ 20.00', async () => {
    const fixture = await setup();
    setInputs(fixture, 'final', '100', '20');
    expect(principal(fixture)).toContain('S/ 80.00');
    expect(lines(fixture)).toContain('Ahorras S/ 20.00 (20%)');
  });

  it('pct mode: 100/80 → 20% de descuento', async () => {
    const fixture = await setup();
    setInputs(fixture, 'pct', '100', '80');
    expect(principal(fixture)).toContain('20% de descuento');
    expect(lines(fixture)).toContain('Ahorras S/ 20.00');
  });

  it('original mode: 80/20 → S/ 100.00', async () => {
    const fixture = await setup();
    setInputs(fixture, 'original', '80', '20');
    expect(principal(fixture)).toContain('S/ 100.00');
    expect(lines(fixture)).toContain('Precio normal antes del descuento');
    expect(lines(fixture)).toContain('El cliente ahorra S/ 20.00');
  });

  it('nxm mode: 2/1 → 50% de descuento', async () => {
    const fixture = await setup();
    setInputs(fixture, 'nxm', '2', '1');
    expect(principal(fixture)).toContain('50% de descuento');
    expect(lines(fixture)).toContain('2x1: cada unidad sale a 50% de su precio');
  });

  it('final mode with costo 50 shows margen + descuento máximo lines', async () => {
    const fixture = await setup();
    setInputs(fixture, 'final', '100', '20', '50');
    expect(lines(fixture)).toContain('Margen con descuento: 37.5%');
    expect(lines(fixture)).toContain('Descuento máximo sin perder: 50%');
  });

  it('original mode with costo: margen sobre el precio final, máximo sobre el normal (R3-calc-cost-lines-units)', async () => {
    const fixture = await setup();
    setInputs(fixture, 'original', '80', '20', '50');
    expect(lines(fixture)).toContain('Margen con descuento: 37.5%');
    expect(lines(fixture)).toContain('Descuento máximo sin perder: 50%');
  });

  it('nxm mode with costo: no muestra líneas de costo (el modo no tiene precios)', async () => {
    const fixture = await setup();
    setInputs(fixture, 'nxm', '2', '1', '50');
    expect(principal(fixture)).toContain('50% de descuento');
    expect(lines(fixture).some((l) => l.includes('Margen con descuento'))).toBe(false);
    expect(lines(fixture).some((l) => l.includes('Descuento máximo'))).toBe(false);
  });

  it('pct mode with b > a hides the result panel', async () => {
    const fixture = await setup();
    setInputs(fixture, 'pct', '100', '120');
    expect(panelHidden(fixture)).toBe(true);
  });

  it('original mode with b >= 100 hides the result panel', async () => {
    const fixture = await setup();
    setInputs(fixture, 'original', '80', '100');
    expect(panelHidden(fixture)).toBe(true);
  });

  it('nxm mode with b >= a hides the result panel', async () => {
    const fixture = await setup();
    setInputs(fixture, 'nxm', '2', '2');
    expect(panelHidden(fixture)).toBe(true);
  });
});
