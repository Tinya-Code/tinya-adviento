import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { ClientLoginModalComponent } from './client-login-modal';
import { environment } from '../../../../../environments/environment';
import { vi } from 'vitest';

describe('ClientLoginModalComponent', () => {
  let component: ClientLoginModalComponent;
  let fixture: ComponentFixture<ClientLoginModalComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientLoginModalComponent],
      providers: [
        provideRouter([]),
        { provide: API_URL, useValue: 'http://localhost:3000' },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientLoginModalComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('transmits the phone as typed in the login body (S1)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok' }), { status: 200 }),
    ) as ReturnType<typeof vi.spyOn>;
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component.setPhone('  +51 999 888 777  ');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const call = fetchSpy.mock.calls[0];
    const body = JSON.parse(call[1].body as string);
    // The front trims only: the API is the single place that normalizes to
    // digits and resolves legacy `+` documents, so `+` must still travel.
    expect(body.phone).toBe('+51 999 888 777');
    expect(body.campaignSlug).toBe(environment.campaignSlug);

    vi.restoreAllMocks();
  });

  it('lands on the calendar after a successful login', async () => {
    sessionStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok' }), { status: 200 }),
    );
    const navSpy = vi
      .spyOn(router, 'navigateByUrl')
      .mockResolvedValue(true);

    component.setPhone('924932128');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(sessionStorage.getItem('session_token')).toBe('tok');
    expect(navSpy).toHaveBeenCalledWith(
      `/c/${environment.campaignSlug}/calendario`,
      { state: { showIntro: true } },
    );
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('keeps the modal open and shows an error if calendar navigation is blocked', async () => {
    sessionStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok' }), { status: 200 }),
    );
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(false);
    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);

    component.setPhone('924932128');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(closedSpy).not.toHaveBeenCalled();
    expect(component.error()).toContain('No se pudo abrir el calendario');
    sessionStorage.clear();
    vi.restoreAllMocks();
  });
});
