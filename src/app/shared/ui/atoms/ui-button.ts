import { Component, computed, input } from '@angular/core';

export type UiButtonVariant = 'primary' | 'secondary' | 'ghost';
export type UiButtonSize = 'md' | 'lg';

/**
 * Atomic button primitive matching the campaign theme tokens (`btn`, `btn-sec`).
 */
@Component({
  selector: 'app-ui-button',
  template: `
    <button
      [type]="type()"
      [disabled]="disabled()"
      [class]="classes()"
    >
      <ng-content />
    </button>
  `,
})
export class UiButton {
  readonly variant = input<UiButtonVariant>('primary');
  readonly size = input<UiButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly pulse = input(false);

  protected readonly classes = computed(() => {
    const base = 'btn inline-flex items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:opacity-50';
    const variantClass =
      this.variant() === 'secondary'
        ? 'btn-sec'
        : this.variant() === 'ghost'
          ? 'bg-transparent border border-white/25 text-inherit hover:bg-white/10'
          : '';
    const sizeClass = this.size() === 'lg' ? 'px-7 py-3.5 text-lg' : 'px-4 py-2 text-sm';
    const pulseClass = this.pulse() ? 'animate-latido' : '';
    return [base, variantClass, sizeClass, pulseClass].filter(Boolean).join(' ');
  });
}
