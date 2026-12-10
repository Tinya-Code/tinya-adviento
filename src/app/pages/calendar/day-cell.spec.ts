import { TestBed } from '@angular/core/testing';
import { DayCellComponent } from './day-cell';

type CellState = 'abierta' | 'libre' | 'bloqueada';

describe('DayCellComponent', () => {
  const setup = async (props?: { dia?: number; estado?: CellState; esHoy?: boolean; glifo?: string }) => {
    await TestBed.configureTestingModule({ imports: [DayCellComponent] }).compileComponents();
    const fixture = TestBed.createComponent(DayCellComponent);
    fixture.componentRef.setInput('dia', props?.dia ?? 7);
    fixture.componentRef.setInput('estado', props?.estado ?? 'libre');
    fixture.componentRef.setInput('esHoy', props?.esHoy ?? false);
    fixture.componentRef.setInput('glifo', props?.glifo ?? '🎁');
    fixture.componentRef.setInput('color', 'var(--primario)');
    fixture.detectChanges();
    return fixture;
  };

  it('shows the day number and the glyph', async () => {
    const fixture = await setup({ dia: 24, glifo: '🔒', estado: 'bloqueada' });
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('24');
    expect(text).toContain('🔒');
  });

  it('exposes the state to styling and to screen readers', async () => {
    const fixture = await setup({ dia: 3, estado: 'abierta', esHoy: true });
    const button = (fixture.nativeElement as HTMLElement).querySelector('button');

    expect(button?.getAttribute('data-estado')).toBe('abierta');
    expect(button?.hasAttribute('data-hoy')).toBe(true);
    expect(button?.getAttribute('aria-label')).toBe('Día 3: abierto');
  });

  it('emits the day number on click', async () => {
    const fixture = await setup({ dia: 5 });
    let clicked = 0;
    fixture.componentInstance.abrir.subscribe((dia) => (clicked = dia));

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(clicked).toBe(5);
  });
});
