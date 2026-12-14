import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotificationService, ScopeState } from '@tinya-code/gas-admin-ui';
import { CAMPAIGN_API } from './core/tokens';
import { MockCampaignApi } from './data/mocks/mock-campaign-api';
import { CampaignStore } from './core/state/campaign.store';
import { AppComponent } from './app';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
      ],
    }).compileComponents();
  });

  it('creates the app and renders the router outlet', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });

  it('renderiza el contenedor de toasts y muestra un toast tras success()', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const notifications = TestBed.inject(NotificationService);
    notifications.success('Registro guardado.');
    fixture.detectChanges();
    const toastHost = fixture.nativeElement.querySelector('app-toast');
    expect(toastHost).not.toBeNull();
    expect(toastHost.textContent).toContain('Registro guardado.');
  });

  it('al cambiar de scope (ScopeState.bump) resetea el CampaignStore (S3)', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const store = TestBed.inject(CampaignStore);
    const state = TestBed.inject(ScopeState);

    await store.load('aviento');
    expect(store.campaign()?.slug).toBe('aviento');

    state.bump();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(store.campaign()).toBeNull();
  });
});
