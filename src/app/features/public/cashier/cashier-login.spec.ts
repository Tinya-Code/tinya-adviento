import { TestBed } from '@angular/core/testing';
import { CashierAuthApi, InvalidPinError } from '../../../domain/contracts';
import { CAMPAIGN_API, CASHIER_AUTH, COUPON_API } from '../../../core/tokens';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CashierLogin } from './cashier-login';

class StubCashierAuth implements CashierAuthApi {
  async login(pin: string): Promise<void> {
    if (pin !== '1234') throw new InvalidPinError();
  }
}

describe('CashierLogin', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CashierLogin],
      providers: [
        CampaignStore,
        { provide: CAMPAIGN_API, useValue: { getBySlug: async () => ({}) as any } },
        { provide: COUPON_API, useValue: {} },
        { provide: CASHIER_AUTH, useValue: new StubCashierAuth() },
      ],
    }).compileComponents();
  });

  it('carga la campaña al abrir /caja, sin :slug en la ruta (regresión R3-cashier-routes-never-load-campaign)', async () => {
    const fixture = TestBed.createComponent(CashierLogin);
    fixture.detectChanges();

    const store = TestBed.inject(CampaignStore);
    expect(store.campaign()).toBeNull();
    for (let i = 0; i < 40 && !store.campaign(); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }

    expect(store.campaign()).not.toBeNull();
  });

  it('PIN incorrecto: muestra el aviso y no renderiza el panel', async () => {
    const fixture = TestBed.createComponent(CashierLogin);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.pin.set('0000');
    await component.onSubmit(new Event('submit') as Event);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('PIN incorrecto');
    expect(fixture.nativeElement.querySelector('app-cashier-panel')).toBeNull();
  });

  it('PIN correcto: renderiza el panel y oculta el aviso', async () => {
    const fixture = TestBed.createComponent(CashierLogin);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.pin.set('1234');
    await component.onSubmit(new Event('submit') as Event);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('PIN incorrecto');
    expect(fixture.nativeElement.querySelector('app-cashier-panel')).not.toBeNull();
  });
});
