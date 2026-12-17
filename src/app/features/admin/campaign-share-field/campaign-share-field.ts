import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { childTree, type FieldSchema, type RootTree } from '@tinya-code/gas-admin-ui';
import * as QRCode from 'qrcode';

/**
 * Custom read-only admin field (`campaign-share`, multi-tenant-links S4) that
 * displays the business's public link `${origin}/c/${slug}`, a copy button,
 * and a scannable SVG QR rendered with `QRCode.create()` (same pattern as
 * `CouponTicketComponent`) plus SVG download.
 */
@Component({
  selector: 'app-campaign-share-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-xl border border-neutral/15 bg-surface p-4 shadow-xs">
      @if (shareUrl(); as url) {
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0 flex-1 space-y-2">
            <p class="text-xs font-medium uppercase tracking-wide text-neutral-light">
              Link público de la campaña
            </p>
            <a
              [href]="url"
              target="_blank"
              rel="noopener noreferrer"
              class="block truncate font-mono text-sm text-primary underline underline-offset-2"
              data-testid="campaign-share-link"
            >
              {{ url }}
            </a>
            <div class="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-neutral/25 bg-surface px-3 py-1.5 text-xs font-medium text-neutral transition-colors hover:bg-neutral/8"
                (click)="copyLink()"
                data-testid="copy-share-link"
              >
                {{ copied() ? '¡Enlace copiado!' : 'Copiar enlace' }}
              </button>
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-neutral/25 bg-surface px-3 py-1.5 text-xs font-medium text-neutral transition-colors hover:bg-neutral/8 disabled:opacity-50"
                [disabled]="qrModules().size === 0"
                (click)="downloadSvg()"
                data-testid="download-share-qr"
              >
                Descargar QR (SVG)
              </button>
            </div>
          </div>

          @if (qrModules().size > 0) {
            <div
              class="shrink-0 self-center rounded-lg border border-neutral/15 bg-white p-3 shadow-xs text-black"
              data-testid="campaign-share-qr"
            >
              <svg
                [attr.viewBox]="'0 0 ' + qrModules().size + ' ' + qrModules().size"
                width="148"
                height="148"
                fill="currentColor"
                aria-label="Código QR del negocio"
              >
                @for (cell of qrModules().cells; track cell.x + ',' + cell.y) {
                  <rect [attr.x]="cell.x" [attr.y]="cell.y" width="1" height="1" />
                }
              </svg>
            </div>
          }
        </div>
      } @else {
        <p class="text-sm text-neutral-light">Sin slug de campaña disponible.</p>
      }
    </div>
  `,
})
export class CampaignShareFieldComponent {
  readonly field = input.required<FieldSchema>();
  readonly tree = input.required<RootTree>();

  readonly copied = signal(false);

  private readonly node = computed(() => childTree<unknown>(this.tree(), this.field().key));
  readonly slug = computed(() => {
    const raw = this.node()().value();
    return typeof raw === 'string' ? raw.trim() : '';
  });

  readonly shareUrl = computed(() => {
    const s = this.slug();
    return s ? `${location.origin}/c/${encodeURIComponent(s)}` : '';
  });

  readonly qrModules = computed(() => {
    const url = this.shareUrl();
    if (!url) return { size: 0, cells: [] as { x: number; y: number }[] };
    try {
      const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
      const modules = qr.modules;
      const size = modules.size;
      const cells: { x: number; y: number }[] = [];
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          if (modules.get(row, col)) cells.push({ x: col, y: row });
        }
      }
      return { size, cells };
    } catch {
      return { size: 0, cells: [] as { x: number; y: number }[] };
    }
  });

  async copyLink(): Promise<void> {
    const url = this.shareUrl();
    if (!url || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      // Clipboard API may reject in non-secure contexts.
    }
  }

  downloadSvg(): void {
    const { size, cells } = this.qrModules();
    const s = this.slug();
    if (!size || !s) return;
    const rects = cells
      .map((c) => `<rect x="${c.x}" y="${c.y}" width="1" height="1"/>`)
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="320" height="320" fill="#000"><rect width="100%" height="100%" fill="#fff"/>${rects}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${s}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
