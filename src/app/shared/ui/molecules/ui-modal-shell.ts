import { Component, effect, HostListener, input, output } from '@angular/core';

/**
 * Reusable accessible modal shell rendered as a fixed centered overlay
 * with backdrop click and Escape key handling.
 */
@Component({
  selector: 'app-ui-modal-shell',
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        (click)="onBackdropClick($event)"
      >
        <dialog
          open
          class="modal relative m-0 max-h-[92vh] w-[min(94vw,520px)] overflow-y-auto rounded-3xl bg-papel text-tinta shadow-2xl"
          [attr.aria-label]="title() || 'Dialog'"
          aria-modal="true"
          (cancel)="onCancel($event)"
        >
          <div class="flex items-center justify-between bg-primario px-4.5 py-3 text-white">
            <h2 class="font-navidad text-2xl font-bold">{{ title() }}</h2>
            <button
              type="button"
              class="cerrar text-3xl leading-none"
              aria-label="Cerrar"
              (click)="closed.emit()"
            >
              ×
            </button>
          </div>
          <div class="dlg-body p-4.5 text-center">
            <ng-content />
          </div>
        </dialog>
      </div>
    }
  `,
  styles: `
    @keyframes aparece {
      from {
        opacity: 0;
        scale: 0.95;
      }
      to {
        opacity: 1;
        scale: 1;
      }
    }

    .modal[open] {
      animation: aparece 0.2s ease-out both;
    }
  `,
})
export class UiModalShell {
  readonly open = input(false);
  readonly title = input('');
  readonly closed = output<void>();

  constructor() {
    effect(() => {
      document.body.style.overflow = this.open() ? 'hidden' : '';
    });
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}
