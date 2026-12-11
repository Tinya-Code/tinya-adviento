import { DestroyRef, ElementRef, inject, Signal, signal } from '@angular/core';

/**
 * Reactive host element width signal backed by `ResizeObserver` and
 * cleaned up automatically via `DestroyRef`. Must be called in a field
 * initializer or injection context.
 */
export function elementWidth(): Signal<number> {
  const el = inject(ElementRef).nativeElement as HTMLElement;
  const width = signal(el.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 800));
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(([entry]) => width.set(entry.contentRect.width));
    ro.observe(el);
    inject(DestroyRef).onDestroy(() => ro.disconnect());
  }
  return width.asReadonly();
}
