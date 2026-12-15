import { Component, computed, input } from '@angular/core';

export type UiButtonVariant = 'primary' | 'secondary' | 'light' | 'ghost';
export type UiButtonSize = 'md' | 'lg';

const VARIANT_CLASS: Record<UiButtonVariant, string> = {
  primary: '',
  secondary: 'btn-sec',
  light: 'btn-claro',
  ghost: 'bg-transparent border border-white/25 text-inherit hover:bg-white/10',
};

/**
 * Atomic button primitive matching the campaign theme tokens (`btn`, `btn-sec`, `btn-claro`).
 */
@Component({
  selector: 'app-ui-button',
  templateUrl: './ui-button.html',
})
export class UiButtonComponent {
  readonly variant = input<UiButtonVariant>('primary');
  readonly size = input<UiButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly pulse = input(false);
  /** Extra CSS classes forwarded directly to the underlying `<button>` element. */
  readonly btnClass = input('');

  protected readonly classes = computed(() => {
    const base =
      'btn inline-flex items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:opacity-50';
    const sizeClass = this.size() === 'lg' ? 'px-7 py-3.5 text-lg' : 'px-4 py-2 text-sm';
    const pulseClass = this.pulse() ? 'animate-latido' : '';
    return [base, VARIANT_CLASS[this.variant()], sizeClass, pulseClass, this.btnClass()]
      .filter(Boolean)
      .join(' ');
  });
}
