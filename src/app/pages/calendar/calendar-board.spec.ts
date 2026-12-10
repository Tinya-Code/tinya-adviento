import { TestBed } from '@angular/core/testing';
import { CalendarBoardComponent } from './calendar-board';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CalendarStore } from '../../../core/state/calendar.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';

describe('CalendarBoardComponent', () => {
  const setup = (overrides?: unknown) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [CalendarBoardComponent],
      providers: [
        CampaignStore,
        CalendarStore,
        {
          provide: CAMPAIGN_API,
          useValue: new MockCampaignApi(overrides as never),
        },
      ],
    });
    const fixture = TestBed.createComponent(CalendarBoardComponent);
    const campaign = TestBed.inject(CampaignStore);
    return { fixture, campaign };
  };

  const diasEnOrden = (fixture: ReturnType<typeof setup>['fixture']): number[] => {
    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('button.casilla');
    return Array.from(botones).map((b) => {
      const label = b.getAttribute('aria-label') ?? '';
      const m = label.match(/Día (\d+):/);
      return m ? Number(m[1]) : -1;
    });
  };

  it('renders a mosaico board with variable spans, different from clasico', async () => {
    const { fixture, campaign } = setup({ diseno: { tipo: 'mosaico' } });
    await campaign.load('aviento');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const spanCeldas = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '[style*="grid-column"][style*="span"]',
    );
    expect(spanCeldas.length).toBeGreaterThan(0);
  });

  it('falls back to clasico for an unknown tipo', async () => {
    const { fixture, campaign } = setup({ diseno: { tipo: 'desconocido' as never } });
    await campaign.load('aviento');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const spanCeldas = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '[style*="grid-column"][style*="span"]',
    );
    expect(spanCeldas.length).toBe(0);
  });

  it('renders a stable order with mezclar and a fixed seed', async () => {
    const overrides = { diseno: { tipo: 'clasico', mezclar: true, semilla: 7 } };
    const { fixture: f1, campaign: c1 } = setup(overrides);
    await c1.load('aviento');
    f1.detectChanges();
    await f1.whenStable();
    f1.detectChanges();
    const orden1 = diasEnOrden(f1);

    const { fixture: f2 } = setup(overrides);
    await TestBed.inject(CampaignStore).load('aviento');
    f2.detectChanges();
    await f2.whenStable();
    f2.detectChanges();
    const orden2 = diasEnOrden(f2);

    expect(orden1).toEqual(orden2);
    expect(orden1).toHaveLength(24);
    expect([...new Set(orden1)]).toHaveLength(24);
  });
});
