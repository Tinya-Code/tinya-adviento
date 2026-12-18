import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { Router } from '@angular/router';
import { setClientSession } from '../../../../core/auth/client-sessions';
import { UiButtonComponent } from '../../shared/ui/atoms';
import { UiModalShellComponent } from '../../shared/ui/molecules';

/** Formato aceptado: móvil peruano de 9 dígitos que empieza con 9 (S10). */
const PE_MOBILE = /^9\d{8}$/;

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
  /**
   * multi-tenant-links S1+S2: no default business — the route supplies it.
   * The client login REQUIRES a slug (API scope, S7): without one the
   * submit shows an error instead of guessing a tenant.
   */
  readonly slug = input<string | null>(null);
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

  /**
   * Normaliza el teléfono: primero a dígitos únicamente (sin `+`, espacios,
   * guiones ni paréntesis — la misma regla que `FieldPhone` de gas-admin-ui y
   * `AuthService.normalizePhone` de adviento-api) y después al formato que
   * pide el producto (S10): **solo el móvil peruano de 9 dígitos**. El
   * identificador de país `51` se tolera venga junto (`+51924932128`) o
   * separado (`+51 924932128`), y también el prefijo internacional `0051`,
   * pero siempre viaja el número de 9 dígitos, igual que lo exige
   * `users.schema.ts` al dar de alta el cliente.
   */
  private sanitize(value: string): string {
    const digits = value.replace(/\D/g, '');
    if (digits.length === 13 && digits.startsWith('0051')) return digits.slice(4);
    if (digits.length === 11 && digits.startsWith('51')) return digits.slice(2);
    return digits;
  }

  /** Normaliza lo que queda tipeado cuando el campo pierde el foco. */
  normalizePhone(): void {
    const normalized = this.sanitize(this.phone());
    if (normalized !== this.phone()) {
      this.phone.set(normalized);
    }
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.loading()) return;
    // Se sanitiza siempre antes de enviar: cubre también el submit con Enter,
    // que no dispara el blur. Así el input sin dígitos (p. ej. "+++ ") falla
    // acá en lugar de viajar al servidor.
    const p = this.sanitize(this.phone());
    this.phone.set(p);
    if (!p) {
      this.error.set('Ingresá tu número de teléfono.');
      return;
    }
    // S10: si no es un móvil de 9 dígitos que empieza con 9 no hay nada que
    // consultar — el lookup en Firestore es exacto, así que un número con el
    // código de país o con otra longitud siempre devolvería 404.
    if (!PE_MOBILE.test(p)) {
      this.error.set('Ingresá 9 dígitos que empiecen con 9.');
      return;
    }
    // multi-tenant-links S1+S2: the API requires a scope (S7) — without a
    // business slug there is nothing to log into, so fail before the call.
    const slug = this.slug();
    if (!slug) {
      this.error.set('Elegí tu negocio para iniciar sesión.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const response = await fetch(`${this.baseUrl}/auth/login/phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: p, campaignSlug: slug }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { message?: string };
        this.error.set(body.message || 'No se pudo iniciar sesión. Intentá de nuevo.');
        return;
      }

      const data = (await response.json()) as {
        token?: string;
        user?: { tenantId?: string };
      };
      if (!data.token) {
        this.error.set('Respuesta inesperada del servidor.');
        return;
      }

      // multi-tenant-links S5: store the token keyed by tenantId (not a single
      // global session_token) so switching businesses preserves each session.
      setClientSession({
        token: data.token,
        tenantId: data.user?.tenantId,
        slug,
      });
      const navigated = await this.router.navigateByUrl(`/c/${slug}/calendario`, {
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
