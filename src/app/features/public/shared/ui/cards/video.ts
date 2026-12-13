import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import type { DayContent } from '../../../../../domain/campaign.types';
import { embedUrl, safeUrl } from '../../../../../domain/url';

/** Día video (S4): embebe el reproductor en lugar del botón de enlace.
 * Acepta YouTube, TikTok y Facebook (port de `tpl-video`). */
@Component({
  selector: 'app-video-day',
  imports: [],
  templateUrl: './video.html',
})
export class VideoDayComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input.required<DayContent>();

  /** Embed armado por `embedUrl()`; `''` cuando no se puede resolver. */
  readonly src = computed(() => {
    const { provider, videoUrl } = this.content();
    return provider ? embedUrl(provider, videoUrl) : '';
  });

  /** Último recurso: un vínculo normal a lo que pegó el admin. */
  readonly fallback = computed(() => (this.src() ? '' : safeUrl(this.content().videoUrl)));

  /**
   * `iframe[src]` es un contexto `resourceUrl`: Angular rechaza un string
   * plano. NO es datos crudos de campaña — `embedUrl()` lo reconstruyó desde
   * un proveedor permitido y un id validado por regex, así que ningún texto
   * de campaña puede llegar al `src`; ese es lo que hace seguro este bypass.
   */
  readonly trustedSrc = computed(() =>
    this.src() ? this.sanitizer.bypassSecurityTrustResourceUrl(this.src()) : null,
  );
}
