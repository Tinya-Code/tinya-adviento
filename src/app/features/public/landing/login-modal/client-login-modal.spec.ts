import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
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
      providers: [provideRouter([]), { provide: API_URL, useValue: 'http://localhost:3000' }],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientLoginModalComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('transmits the phone sanitized to 9 digits in the login body (S4/S10)', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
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
    // Same rule as `FieldPhone` and `AuthService.normalizePhone` (digits only,
    // no `+`), plus the Peru mobile rule: 9 digits starting with 9 — the
    // `51` country identifier is dropped (bugfix-batch S4 + S10).
    expect(body.phone).toBe('999888777');
    expect(body.campaignSlug).toBe('aviento');

    vi.restoreAllMocks();
  });

  it('sends the same 9-digit phone for every formatting variant of the number', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ token: 'tok' }), { status: 200 }),
      ) as ReturnType<typeof vi.spyOn>;
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.componentRef.setInput('slug', 'aviento');
    const sent: string[] = [];
    for (const variant of [
      '+51 924932128',
      '+51924932128',
      '51 924 932 128',
      '0051 924932128',
      '9 249 321 28',
      ' 924932128 ',
    ]) {
      component.setPhone(variant);
      fixture.detectChanges();
      await component.onSubmit(new Event('submit') as Event);
      await fixture.whenStable();
      const call = fetchSpy.mock.calls[fetchSpy.mock.calls.length - 1];
      sent.push(JSON.parse(call[1].body as string).phone);
    }

    expect(sent).toEqual(Array(6).fill('924932128'));

    vi.restoreAllMocks();
  });

  it('rejects anything that is not 9 digits starting with 9 (S10)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    fixture.componentRef.setInput('slug', 'aviento');
    for (const invalid of ['123456789', '9249321', '9249321288', '92493212a', '519249321280']) {
      component.setPhone(invalid);
      fixture.detectChanges();

      await component.onSubmit(new Event('submit') as Event);
      await fixture.whenStable();

      expect(component.error()).toBe('Ingresá 9 dígitos que empiecen con 9.');
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('normalizes the visible value when the field loses focus', () => {
    // The modal shell only renders its content while open.
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('slug', 'aviento');
    component.setPhone('+51 924 932 128');
    fixture.detectChanges();

    const input = fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(component.phone()).toBe('924932128');
    expect(input.value).toBe('924932128');
  });

  it('refuses a phone with no digits before calling the API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    fixture.componentRef.setInput('slug', 'aviento');
    component.setPhone('  +()  ');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(component.error()).toBe('Ingresá tu número de teléfono.');
    vi.restoreAllMocks();
  });

  it('lands on the calendar after a successful login', async () => {
    sessionStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok', user: { id: 'u1', tenantId: 't_aviento' } }), {
        status: 200,
      }),
    );
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.componentRef.setInput('slug', 'aviento');
    component.setPhone('924932128');
    fixture.detectChanges();

    await component.onSubmit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(JSON.parse(sessionStorage.getItem('client_sessions') ?? '{}')).toEqual({
      t_aviento: 'tok',
    });
    expect(navSpy).toHaveBeenCalledWith('/c/aviento/calendario', { state: { showIntro: true } });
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
