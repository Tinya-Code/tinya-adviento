import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';

/**
 * Login dedicado del cliente: solo teléfono, sin email ni contraseña.
 * Llama a POST /auth/login/phone y, si existe el usuario, guarda el
 * token de sesión y redirige al calendario.
 */
@Component({
  selector: 'app-client-login',
  template: `
    <main class="flex min-h-[100svh] items-center justify-center bg-surface px-4">
      <div class="w-full max-w-sm rounded-xl border border-neutral/20 bg-surface-raised p-8 shadow-sm">
        <h1 class="font-display text-lg font-semibold">Entrar</h1>
        <p class="mt-1 text-sm text-neutral">Ingresá tu número de teléfono</p>

        <form (submit)="submit($event)" novalidate class="mt-6 space-y-4">
          <div>
            <label
              for="phone"
              class="block text-sm font-medium text-neutral"
              >Teléfono</label
            >
            <input
              id="phone"
              name="phone"
              type="tel"
              autocomplete="tel"
              placeholder="Ej. +5491123456789"
              required
              [value]="phone()"
              (input)="setPhone($any($event.target).value)"
              class="mt-1 w-full rounded-lg border border-neutral/40 bg-surface px-3 py-2 text-sm text-neutral placeholder:text-neutral/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            />
          </div>

          @if (error()) {
            <p role="alert" class="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {{ error() }}
            </p>
          }

          <button
            type="submit"
            [class.loading]="loading()"
            [disabled]="loading()"
            class="w-full bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Entrar
          </button>
        </form>
      </div>
    </main>
  `,
  imports: [],
})
export class ClientLoginComponent {
  private readonly baseUrl = inject(API_URL);
  private readonly router = inject(Router);

  readonly phone = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  setPhone(value: string): void {
    // S1/S4: se envía tal cual (solo trim). La normalización a dígitos vive
    // únicamente en la API, que también resuelve los documentos con `+`.
    this.phone.set(value.trim());
    this.error.set(null);
  }

  async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.loading()) return;
    const p = this.phone();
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
        body: JSON.stringify({ phone: p }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          message?: string;
        };
        this.error.set(
          body.message || 'No se pudo iniciar sesión. Intentá de nuevo.',
        );
        return;
      }

      const data = (await response.json()) as { token?: string; user?: unknown };
      if (data.token) {
        sessionStorage.setItem('session_token', data.token);
        void this.router
          .navigateByUrl(`/c/${environment.campaignSlug}/calendario`)
          .catch(() => undefined);
      } else {
        this.error.set('Respuesta inesperada del servidor.');
      }
    } catch {
      this.error.set('No se pudo conectar con el servidor.');
    } finally {
      this.loading.set(false);
    }
  }
}
