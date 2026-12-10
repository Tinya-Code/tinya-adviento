import { Component, inject, computed } from '@angular/core';
import { CampaignStore } from '../../../core/state/campaign.store';
import { safeUrl } from '../../../domain/url';
import { EffectsService, centroDe, prefersReducedMotion } from './effects.service';
import type { SocialConfig } from '../../../domain/campaign.types';

/**
 * Social wall + contact chips (port of `Vista.pie`, doc/calendario-adviento-v2.html
 * lines 874-879 and `tpl-red` line 406).
 *
 * One link per configured network in `config.redes` (whatsapp → `https://wa.me/<n>`,
 * the rest via `safeUrl`), skipping empty/unsafe values. Contact chips for
 * `negocio.direccion`, `contacto.telefono`, `contacto.horario`, plus a `Cómo llegar`
 * link only when `contacto.mapa` is a safe URL. Tapping a network swings its
 * light and throws candy confetti (port of the `red` branch of `Casa.iniciar`).
 * Reads `CampaignStore` signals, never writes.
 */
@Component({
  selector: 'app-social-wall',
  templateUrl: './social-wall.html',
  styleUrl: './social-wall.css',
  host: { class: 'flex flex-wrap items-start justify-center gap-3 px-2 pb-9' },
})
export class SocialWallComponent {
  private readonly campaign = inject(CampaignStore);

  private readonly config = computed(() => this.campaign.config() ?? null);
  readonly redes = computed(() => this.config()?.redes ?? null);
  readonly contacto = computed(() => this.config()?.contacto ?? null);

  /** One link object per configured, safe network. Whatsapp is wa.me; the rest via safeUrl. */
  readonly links = computed(() => {
    const redes = this.redes();
    if (!redes) return [];
    const entries: { key: keyof SocialConfig; nombre: string; icono: string; url: string }[] = [
      { key: 'whatsapp', nombre: 'WhatsApp', icono: phoneIcon, url: waUrl(redes.whatsapp) },
      { key: 'instagram', nombre: 'Instagram', icono: cameraIcon, url: safeUrl(redes.instagram) },
      { key: 'facebook', nombre: 'Facebook', icono: fIcon, url: safeUrl(redes.facebook) },
      { key: 'tiktok', nombre: 'TikTok', icono: musicIcon, url: safeUrl(redes.tiktok) },
      { key: 'web', nombre: 'Web', icono: globeIcon, url: safeUrl(redes.web) },
    ];
    return entries.filter((e) => e.url !== '');
  });

  readonly direccion = computed(() => this.config()?.negocio.direccion ?? '');
  readonly telefono = computed(() => this.contacto()?.telefono ?? '');
  readonly horario = computed(() => this.contacto()?.horario ?? '');

  /** `Cómo llegar` link when `contacto.mapa` is a safe URL. */
  readonly mapaUrl = computed(() => safeUrl(this.contacto()?.mapa ?? ''));

  private readonly effects = inject(EffectsService);

  /** Port of the `red` branch of `Casa.iniciar`: swing the light, throw candy. */
  protected tocar(event: Event): void {
    const el = event.currentTarget as Element | null;
    const { x, y } = centroDe(el);

    if (!prefersReducedMotion()) {
      el?.animate?.(
        [
          { transform: 'rotate(0)' },
          { transform: 'rotate(-25deg)' },
          { transform: 'rotate(20deg)' },
          { transform: 'rotate(-8deg)' },
          { transform: 'rotate(0)' },
        ],
        { duration: 700 },
      );
    }

    this.effects.confeti(x, y, ['🍬', '🍫', '⭐'], 10);
  }
}

const waUrl = (value: string): string => {
  const n = (value ?? '').trim();
  return n ? `https://wa.me/${n}` : '';
};

// Simple, distinct decorative icons for the hanging-light links (tpl-red).
const phoneIcon = 'M15 3a2 2 0 0 1 2 2v1c0 2.6-2.1 4.8-4.8 5.6.9.3 1.5 1 1.5 1.8 0 1-0.7 1.8-1.7 1.8-1 0-0.5-0.1-1-0.3-1.4l-1.5-3.2c-0.1-0.2-0.2-0.4-0.4-0.6L9 4c-0.2-0.4-0.5-0.8-0.9-1-0.4-0.3-0.9-0.5-1.4-0.5-1.1 0-2.2 0.9-2.4 2.1l-0.1 1c-0.1 0.4-0.1 0.8 0.1 1.2l1.6 3.2c0.2 0.4 0.5 0.8 0.9 1 0.3 0.1 0.7 0.2 1 0.2 0.9 0 1.6-0.7 1.6-1.6 0-0.9-0.7-1.6-1.6-1.6-0.9 0-1.6 0.7-1.6 1.6 0 0.9 0.7 1.6 1.6 1.6 1 0 1.8-0.7 1.8-1.6 0-0.1 0-0.3-0.1-0.4l-1.5-3.2c-0.2-0.4-0.5-0.8-0.9-1-0.4-0.3-0.9-0.5-1.4-0.5-1 0-2 0.8-2.2 1.8l-0.1 1c-0.1 0.4-0.1 0.8 0.1 1.2l1.6 3.2c0.2 0.4 0.5 0.8 0.9 1h0c0.3 0.1 0.7 0.2 1 0.2 1 0 1.8-0.7 1.8-1.7 0-0.9-0.7-1.7-1.7-1.7-0.9 0-1.7 0.7-1.7 1.6 0 0.9 0.7 1.7 1.7 1.7 0.8 0 1.5-0.6 1.7-1.4l1.1-2.1c0.2-0.3 0.4-0.7 0.6-1.1l1.5 3.2c0.2 0.4 0.5 0.8 0.9 1 0.3 0.1 0.7 0.2 1 0.2 0.4 0 0.9-0.2 1.1-0.5l1.5-3.2c0.2-0.4 0.2-0.8 0.1-1.2';
const cameraIcon = 'M10 2a6 6 0 0 0-6 6v4a6 6 0 0 0 6 6h4a6 6 0 0 0 6-6V8a6 6 0 0 0-6-6zm0 1a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z';
const fIcon = 'M3 4c-1.1 0-2 0.9-2 2v16c0 1.1 0.9 2 2 2h10c1.1 0 2-0.9 2-2V8h-3l-1-3-3-3H3z';
const musicIcon = 'M18 3a6 6 0 0 0-6 6v1l-3.3-2.8c-0.9-0.8-2.1-0.8-3 0l-3.3 2.8V9a6 6 0 1 0 12 0v-3a6 6 0 0 0-6-6';
const globeIcon = 'M12 2c5.5 0 10 4.5 10 10s-4.5 10-10 10S2 17.5 2 12 6.5 2 12 2m0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16m-7 8a5 5 0 0 1 5-5h1.3c1 0 2 0.7 2.3 1.7l1 2.1c0.2 0.4 0.4 0.8 0.5 1.2l1.5 3c0.2 0.4 0.5 0.8 0.9 1h0c0.3 0.1 0.7 0.2 1 0.2 0.5 0 1-0.3 1.1-0.7l1.5-3c0.2-0.4 0.3-0.8 0.4-1.2l1-2.1c0.3-1 1.1-1.7 2.2-1.7h1.3c2.8 0 5 2.2 5 5s-2.2 5-5 5h-1.3c-1 0-2-0.7-2.3-1.7l-1-2.1c-0.2-0.4-0.4-0.8-0.5-1.2l-1.5-3c-0.2-0.4-0.5-0.8-0.9-1h0c-0.3-0.1-0.7-0.2-1-0.2-0.5 0-1 0.3-1.1 0.7l-1.5 3c-0.2 0.4-0.3 0.8-0.4 1.2l-1 2.1c-0.3 1-1.1 1.7-2.2 1.7H5c-2.8 0-5-2.2-5-5s2.2-5 5-5';
