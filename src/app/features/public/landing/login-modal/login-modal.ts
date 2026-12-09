import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthOrchestratorService } from '../../../../core/orchestrators/auth-orchestrator.service';
import { UiButton } from '../../../../shared/ui/atoms';
import { UiModalShell } from '../../../../shared/ui/molecules';
import { LoadingScreenService } from '../../loading-screens/loading-screen.service';
import { environment } from '../../../../../environments/environment';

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
  imports: [UiModalShell, UiButton],
  template: `
    <app-ui-modal-shell [open]="open()" title="Ingresar" (closed)="closed.emit()">
      <form class="space-y-4 text-left" (submit)="onSubmit($event)" novalidate>
        <div>
          <label for="login-email" class="block text-sm font-semibold">Correo electrónico</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autocomplete="email"
            required
            [value]="email()"
            (input)="email.set($any($event.target).value)"
            placeholder="tu@correo.com"
            class="mt-1 w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:outline-2 focus:outline-primario"
          />
        </div>

        <div>
          <label for="login-password" class="block text-sm font-semibold">Contraseña</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autocomplete="current-password"
            required
            [value]="password()"
            (input)="password.set($any($event.target).value)"
            placeholder="••••••••"
            class="mt-1 w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:outline-2 focus:outline-primario"
          />
        </div>

        @if (error(); as err) {
          <p role="alert" class="rounded-xl bg-red-100 px-3 py-2 text-sm font-medium text-red-700">
            {{ err }}
          </p>
        }

        <div class="pt-1">
          <app-ui-button type="submit" size="md" [disabled]="loading()" class="w-full">
            {{ loading() ? 'Ingresando…' : 'Iniciar sesión' }}
          </app-ui-button>
        </div>

        @if (hasFirebase) {
          <div class="pt-1">
            <app-ui-button
              type="button"
              variant="secondary"
              size="md"
              [disabled]="loading()"
              class="w-full"
              (click)="onGoogleLogin()"
            >
              Continuar con Google
            </app-ui-button>
          </div>
        }
      </form>
    </app-ui-modal-shell>
  `,
})
export class LoginModalComponent {
  private readonly auth = inject(AuthOrchestratorService);
  private readonly router = inject(Router);
  private readonly loadingScreen = inject(LoadingScreenService);

  readonly open = input(false);
  readonly slug = input(environment.campaignSlug);
  readonly closed = output<void>();

  readonly email = signal('');
  readonly password = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hasFirebase = Boolean(environment.firebase.apiKey);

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
