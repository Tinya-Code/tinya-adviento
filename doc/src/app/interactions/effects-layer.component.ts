import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { InteractionService } from './interaction.service';

/** Colocar UNA vez en el componente raíz. Es un popover: queda en la capa superior, por encima de cualquier <dialog>. */
@Component({
  selector: 'app-effects-layer', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #layer popover="manual" class="pointer-events-none fixed inset-0 m-0 size-full overflow-hidden border-0 bg-transparent p-0 text-texto"></div>`,
})
export class EffectsLayerComponent implements AfterViewInit {
  private layer = viewChild.required<ElementRef<HTMLElement>>('layer');
  private fx = inject(InteractionService);
  ngAfterViewInit() { this.fx.attach(this.layer().nativeElement); }
}
