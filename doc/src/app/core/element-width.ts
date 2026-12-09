import { DestroyRef, ElementRef, Signal, inject, signal } from '@angular/core';

/** Ancho del elemento host como signal (reemplaza a parentElement.clientWidth). Llamar en un field initializer. */
export function elementWidth(): Signal<number> {
  const el = inject(ElementRef).nativeElement as HTMLElement, w = signal(el.clientWidth);
  const ro = new ResizeObserver(([e]) => w.set(e.contentRect.width));
  ro.observe(el); inject(DestroyRef).onDestroy(() => ro.disconnect());
  return w.asReadonly();
}
