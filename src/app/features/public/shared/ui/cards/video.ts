import { Component, computed, effect, ElementRef, inject, input, Renderer2, viewChild } from '@angular/core';
import { safeUrl } from '../../../../../domain/url';
import type { DayContent } from '../../../../../domain/campaign.types';

/** Video del día: YouTube/Vimeo → embed sin cookies, archivo → `<video>`, más
 * un enlace de fallback (port of `tpl-video`). El `src` del medio se asigna
 * imperativamente con `Renderer2` porque Angular bloquea las URLs de recurso
 * (`iframe`/`video`) en el enlace de plantilla sin `bypassSecurityTrust*`,
 * que la regla de aceptación prohíbe. Toda la URL pasa primero por `safeUrl`. */
@Component({
  selector: 'app-video-day',
  imports: [],
  templateUrl: './video.html',
})
export class VideoDayComponent {
  readonly content = input.required<DayContent>();
  private readonly renderer = inject(Renderer2);

  readonly iframeEl = viewChild<ElementRef>('iframeEl');
  readonly videoEl = viewChild<ElementRef>('videoEl');

  readonly youtubeId = computed(() => {
    const m = this.content().url?.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
    return m ? m[1] : null;
  });

  readonly vimeoId = computed(() => {
    const m = this.content().url?.match(/vimeo\.com\/(\d+)/);
    return m ? m[1] : null;
  });

  readonly embedSrc = computed(() => {
    const yt = this.youtubeId();
    if (yt) return `https://www.youtube-nocookie.com/embed/${yt}`;
    const vm = this.vimeoId();
    if (vm) return `https://player.vimeo.com/video/${vm}`;
    return safeUrl(this.content().url);
  });

  readonly isEmbed = computed(() => Boolean(this.youtubeId() || this.vimeoId()));

  readonly isVideoFile = computed(() => !this.isEmbed() && Boolean(this.embedSrc()));

  constructor() {
    effect(() => {
      const src = this.embedSrc();
      const iframe = this.iframeEl();
      const video = this.videoEl();
      if (this.isEmbed() && iframe) this.renderer.setAttribute(iframe.nativeElement, 'src', src);
      if (this.isVideoFile() && video) this.renderer.setAttribute(video.nativeElement, 'src', src);
    });
  }
}
