import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { ClientLoginComponent } from './client-login';
import { environment } from '../../../environments/environment';
import { vi } from 'vitest';

describe('ClientLoginComponent', () => {
  let component: ClientLoginComponent;
  let fixture: ComponentFixture<ClientLoginComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientLoginComponent],
      providers: [
        provideRouter([]),
        { provide: API_URL, useValue: 'http://localhost:3000' },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientLoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have empty phone initially', () => {
    expect(component.phone()).toBe('');
  });

  it('should not be loading initially', () => {
    expect(component.loading()).toBe(false);
  });

  it('should have no error initially', () => {
    expect(component.error()).toBeNull();
  });

  it('transmits the phone as typed in the login body (S1)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok' }), { status: 200 }),
    ) as ReturnType<typeof vi.spyOn>;

    component.setPhone('  +51 999 888 777  ');
    fixture.detectChanges();

    await component.submit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const call = fetchSpy.mock.calls[0];
    const body = JSON.parse(call[1].body as string);
    // The front trims only: the API is the single place that normalizes to
    // digits and resolves legacy `+` documents, so `+` must still travel.
    expect(body.phone).toBe('+51 999 888 777');

    vi.restoreAllMocks();
  });

  it('lands on the calendar after a successful login', async () => {
    sessionStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ token: 'tok' }), { status: 200 }),
    );
    const navSpy = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);

    component.setPhone('924932128');
    fixture.detectChanges();
    await component.submit(new Event('submit') as Event);
    await fixture.whenStable();

    expect(sessionStorage.getItem('session_token')).toBe('tok');
    expect(navSpy).toHaveBeenCalledWith(`/c/${environment.campaignSlug}/calendario`);
    sessionStorage.clear();
    vi.restoreAllMocks();
  });
});
