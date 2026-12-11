import { Component, effect, HostListener, input, output } from '@angular/core';

/**
 * Reusable accessible modal shell rendered as a fixed centered overlay
 * with backdrop click and Escape key handling.
 */
@Component({
  selector: 'app-ui-modal-shell',
  templateUrl: './ui-modal-shell.html',
  styleUrl: './ui-modal-shell.css',
})
export class UiModalShellComponent {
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
