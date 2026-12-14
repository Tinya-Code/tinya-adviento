import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotificationService } from '@tinya-code/gas-admin-ui';
import { AppComponent } from './app';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])],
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
});
