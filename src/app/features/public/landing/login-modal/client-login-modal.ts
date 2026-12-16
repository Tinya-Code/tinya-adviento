import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { UiButtonComponent } from '../../shared/ui/atoms';
import { UiModalShellComponent } from '../../shared/ui/molecules';

/**
 * Modal de login dedicado del CLIENTE: solo teléfono, sin email ni
 * contraseña. Se abre desde el botón "🎁 Abrir mi calendario" del
 * hero del landing.
 *
 * Llama a POST /auth/login/phone y, si el usuario existe, guarda el token
 * de sesión y redirige al calendario de la campaña.
 */
@Component({
  selector: 'app-client-login-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiModalShellComponent, UiButtonComponent],
  templateUrl: './client-login-modal.html',
})
export class ClientLoginModalComponent {
  readonly open = input(false);
  readonly slug = input(environment.campaignSlug);
  readonly closed = output<void>();

  readonly phone = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private readonly baseUrl = inject(API_URL);
  private readonly router = inject(Router);

  setPhone(value: string): void {
    this.phone.set(value.trim());
    this.error.set(null);
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.loading()) return;
    // S1/S4: se envía tal cual (solo trim). La normalización a dígitos vive
    // únicamente en la API, que también resuelve los documentos con `+`.
    const p = this.phone().trim();
    if (!p) {
      this.error.set('Ingresá tu número de teléfono.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const response = await fetch(`${this.baseUrl}/auth/login/phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: p, campaignSlug: this.slug() }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { message?: string };
        this.error.set(body.message || 'No se pudo iniciar sesión. Intentá de nuevo.');
        return;
      }

      const data = (await response.json()) as { token?: string; user?: unknown };
      if (!data.token) {
        this.error.set('Respuesta inesperada del servidor.');
        return;
      }

      sessionStorage.setItem('session_token', data.token);
      const navigated = await this.router.navigateByUrl(`/c/${this.slug()}/calendario`, {
        state: { showIntro: true },
      });
      if (navigated) {
        this.closed.emit();
      } else {
        this.error.set('No se pudo abrir el calendario. Verificá que la campaña esté activa.');
      }
    } catch {
      this.error.set('No se pudo conectar con el servidor.');
    } finally {
      this.loading.set(false);
    }
  }
}
