import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthOrchestratorService } from '../../../core/orchestrators/auth-orchestrator.service';
import { MOCK_AUTH_USERS, type MockUserRecord } from '../../../data/mocks/mock-auth.seed';
import { UiBadgeComponent, UiButtonComponent } from '../../../features/public/shared/ui/atoms';
import { UiModalShellComponent } from '../../../features/public/shared/ui/molecules';
import { LoadingScreenService } from '../../../features/public/services/loading-screen.service';
import { environment } from '../../../../environments/environment';

/**
 * Login Modal opened from the landing header's "Ingresar" button.
 *
 * Routes by authenticated role:
 * - `admin` → `/admin/dashboard`
 * - `superadmin` → `/super/tenants`
 * - `usuario` (customer) → triggers the loading/intro screen and navigates to `/c/:slug/calendario`
 */
@Component({
  selector: 'app-login-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiModalShellComponent, UiButtonComponent, UiBadgeComponent],
  templateUrl: './login-modal.html',
})
export class LoginModalComponent {
  readonly auth = inject(AuthOrchestratorService);
  private readonly router = inject(Router);
  private readonly loadingScreen = inject(LoadingScreenService);

  readonly open = input(false);
  readonly slug = input(environment.campaignSlug);
  readonly closed = output<void>();

  readonly mockUsers = MOCK_AUTH_USERS;
  readonly email = signal('');
  readonly password = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hasFirebase = Boolean(environment.firebase.apiKey);

  async loginWithMock(mockUser: MockUserRecord): Promise<void> {
    this.email.set(mockUser.email);
    this.password.set(mockUser.password);
    await this.authenticate(() => this.auth.login(mockUser.email, mockUser.password));
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const email = this.email().trim();
    const password = this.password();

    if (!email || !password) {
      this.error.set('Ingresa tu correo y contraseña.');
      return;
    }

    await this.authenticate(() => this.auth.login(email, password));
  }

  async onGoogleLogin(): Promise<void> {
    await this.authenticate(() => this.auth.loginWithGoogle());
  }

  private async authenticate(action: () => Promise<{ role?: string }>): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const user = await action();
      const role = user?.role || this.auth.role();
      this.closed.emit();

      if (role === 'superadmin') {
        await this.router.navigate(['/super/tenants']);
        return;
      }

      if (role === 'admin') {
        await this.router.navigate(['/admin/dashboard']);
        return;
      }

      // Customer (`usuario`): show the loading/intro screen and enter the calendar.
      this.loadingScreen.show();
      await this.router.navigate(['/c', this.slug(), 'calendario']);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'No pudimos iniciar sesión. Verifica tus credenciales.';
      this.error.set(message);
    } finally {
      this.loading.set(false);
    }
  }
}
