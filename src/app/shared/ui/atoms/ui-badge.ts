import { Component, computed, input } from '@angular/core';

export type UiBadgeVariant = 'accent' | 'neutral' | 'success' | 'danger';

/**
 * Atomic status/label badge.
 */
@Component({
  selector: 'app-ui-badge',
  template: `
    <span [class]="classes()">
      <ng-content />
    </span>
  `,
})
export class UiBadge {
  readonly variant = input<UiBadgeVariant>('neutral');

  protected readonly classes = computed(() => {
    const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold';
    switch (this.variant()) {
      case 'accent':
        return `${base} bg-acento/20 text-acento border border-acento/40`;
      case 'success':
        return `${base} bg-emerald-500/20 text-emerald-200 border border-emerald-400/40`;
      case 'danger':
        return `${base} bg-red-500/20 text-red-200 border border-red-400/40`;
      default:
        return `${base} bg-white/10 text-inherit border border-white/20`;
    }
  });
}
