import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { ClientLoginModalComponent } from './client-login-modal';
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

    // The slug comes from the route (S2): bind it the way the landing does.
    fixture.componentRef.setInput('slug', 'aviento');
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
    expect(body.campaignSlug).toBe('aviento');

    vi.restoreAllMocks();
  });

  it('lands on the calendar after a successful login', async () => {
    sessionStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok', user: { id: 'u1', tenantId: 't_aviento' } }), {
        status: 200,
      }),
    );
    const navSpy = vi
      .spyOn(router, 'navigateByUrl')
      .mockResolvedValue(true);

    fixture.componentRef.setInput('slug', 'aviento');
    component.setPhone('924932128');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(JSON.parse(sessionStorage.getItem('client_sessions') ?? '{}')).toEqual({
      t_aviento: 'tok',
    });
    expect(navSpy).toHaveBeenCalledWith(
      '/c/aviento/calendario',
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

    fixture.componentRef.setInput('slug', 'aviento');
    component.setPhone('924932128');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(closedSpy).not.toHaveBeenCalled();
    expect(component.error()).toContain('No se pudo abrir el calendario');
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('refuses to log in without a business slug (multi-tenant-links S1)', async () => {
    sessionStorage.clear();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    // No `slug` input bound: there is no tenant to scope the login to (S7).
    component.setPhone('924932128');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(component.error()).toBe('Elegí tu negocio para iniciar sesión.');
    expect(sessionStorage.getItem('client_sessions')).toBeNull();
    vi.restoreAllMocks();
  });

  it('preserves sessions of other businesses when logging into a second tenant (S5)', async () => {
    sessionStorage.clear();
    sessionStorage.setItem('client_sessions', JSON.stringify({ t_cafe: 'tok-cafe' }));
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok-mia', user: { id: 'u2', tenantId: 't_mia' } }), {
        status: 200,
      }),
    );
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.componentRef.setInput('slug', 'mia-beauty');
    component.setPhone('924932128');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(JSON.parse(sessionStorage.getItem('client_sessions') ?? '{}')).toEqual({
      t_cafe: 'tok-cafe',
      t_mia: 'tok-mia',
    });
    sessionStorage.clear();
    vi.restoreAllMocks();
  });
});
