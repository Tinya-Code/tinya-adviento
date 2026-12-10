import { TestBed } from '@angular/core/testing';
import { ShapeCellComponent } from './shape-cell';

type CellState = 'abierta' | 'libre' | 'bloqueada';

describe('ShapeCellComponent', () => {
  const setup = async (props?: { dia?: number; estado?: CellState; cells?: number[][] }) => {
    await TestBed.configureTestingModule({ imports: [ShapeCellComponent] }).compileComponents();
    const fixture = TestBed.createComponent(ShapeCellComponent);
    fixture.componentRef.setInput('dia', props?.dia ?? 7);
    fixture.componentRef.setInput('estado', props?.estado ?? 'libre');
    fixture.componentRef.setInput('cells', props?.cells ?? [[0, 0]]);
    fixture.detectChanges();
    return fixture;
  };

  it('shows the day number and the state label', async () => {
    const fixture = await setup({ dia: 24, estado: 'bloqueada' });
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent).toContain('24');
    expect(root.querySelector('button')?.getAttribute('aria-label')).toBe('Día 24: bloqueado');
  });

  it('emits the day number on click', async () => {
    const fixture = await setup({ dia: 5 });
    let clicked = 0;
    fixture.componentInstance.abrir.subscribe((dia) => (clicked = dia));

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(clicked).toBe(5);
  });

  it('re-enables pointer events on the fill path (the button itself is pointer-events-none)', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement as HTMLElement;
    const button = root.querySelector('button');
    const fill = root.querySelectorAll('svg path')[0];

    expect(button?.className).toContain('pointer-events-none');
    expect(fill?.getAttribute('class') ?? '').toContain('pointer-events-auto');
    expect(fill?.getAttribute('class') ?? '').toContain('cursor-pointer');
  });
});
