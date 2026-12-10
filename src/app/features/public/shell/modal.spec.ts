import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { ModalComponent } from '../overlays/modal';
import { ModalService } from '../overlays/modal';

describe('Modal', () => {
  const setup = async (overrides?: Record<string, unknown>) => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
      providers: [
        CampaignStore,
        CalendarStore,
        ModalService,
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi(overrides) },
        provideRouter([]),
      ],
    }).compileComponents();

    await TestBed.inject(CampaignStore).load('aviento');
  };

  it('closes the view with close()', async () => {
    await setup();
    const modal = TestBed.inject(ModalService);
    modal.open({ kind: 'dia', dia: 5 });
    expect(modal.view()).toEqual({ kind: 'dia', dia: 5 });

    modal.close();
    expect(modal.view()).toBeNull();
  });

  it('renders "Aún no…" with the right date on a locked day', async () => {
    // unlockMode: fecha with start far in the future → every day is locked
    await setup({
      calendario: { totalDias: 5, fechaInicio: '2030-12-01', unlockMode: 'fecha' },
    } as any);
    const modal = TestBed.inject(ModalService);
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.detectChanges();

    modal.open({ kind: 'dia', dia: 3 });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Aún no…');
    expect(text).toContain('3 se abre el');
    expect(text).toContain('¡Vuelve ese día para descubrir tu sorpresa!');
  });

  it('renders the content on an available day', async () => {
    await setup();
    const modal = TestBed.inject(ModalService);
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.detectChanges();

    // dia 1 = cupon Corte de cabello (todo mode → available)
    modal.open({ kind: 'dia', dia: 1 });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Día 1');
    expect(text).toContain('20% OFF');
  });

  it('renders the calculator inside the dialog for kind calculadora', async () => {
    await setup();
    const modal = TestBed.inject(ModalService);
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.detectChanges();

    modal.open({ kind: 'calculadora' });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('¿Qué quieres calcular?');
    expect(text).toContain('Precio final con descuento');
    expect(text).toContain('Costo del producto (opcional)');
  });
});
