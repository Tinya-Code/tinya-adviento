import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DayVM } from '../core/models';
import { ShapeVM, themeColor } from '../core/grid-math';

/** Casilla con forma libre (puzzle, tetris, mapa): el SVG dibuja la pieza y el número va en su celda central. */
@Component({
  selector: 'button[appDayShape]', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "casilla group pointer-events-none relative min-w-0 text-white data-[estado=abierta]:text-(--color) data-[estado=bloqueada]:brightness-70 data-[estado=bloqueada]:saturate-50 data-hoy:z-2 data-hoy:animate-latido data-hoy:drop-shadow-[0_0_10px_var(--acento)]",
    '[attr.data-dia]': 'vm().day', '[attr.data-estado]': 'vm().state',
    '[attr.data-hoy]': 'vm().today && vm().state !== "abierta" ? "" : null',
    '[style.--color]': 'color()', '[attr.aria-label]': 'label()', '[style.grid-area]': 'shape().gridArea ?? null',
  },
  template: `
    <svg class="absolute inset-0 size-full overflow-visible" preserveAspectRatio="none" aria-hidden="true" [attr.viewBox]="shape().viewBox">
      <path class="pointer-events-auto cursor-pointer fill-(--color) transition group-hover:brightness-125 group-data-[estado=abierta]:fill-papel" [attr.d]="shape().fill" />
      <path class="fill-none stroke-white/50 [stroke-linecap:round] group-data-[estado=abierta]:stroke-(--color)" [attr.d]="shape().border" [attr.stroke-width]="shape().stroke" />
    </svg>
    <span class="pointer-events-none absolute flex flex-col items-center justify-center"
          [style.left]="shape().label.left" [style.top]="shape().label.top" [style.width]="shape().label.width" [style.height]="shape().label.height">
      <span class="num relative z-1 font-navidad text-[clamp(1.3rem,4.5vw,2.4rem)] leading-none font-bold [text-shadow:0_2px_3px_#0009] group-data-[estado=abierta]:[text-shadow:none]">{{ vm().day }}</span><span class="estado relative z-1 text-[clamp(.85rem,2.5vw,1.3rem)] leading-none">{{ vm().icon }}</span>
    </span>`,
})
export class DayShapeComponent {
  vm = input.required<DayVM>();
  shape = input.required<ShapeVM>();
  index = input(0);
  color = computed(() => themeColor(this.index()));
  label = computed(() => `Día ${this.vm().day}: ${{ abierta: 'abierto', libre: 'disponible', bloqueada: 'bloqueado' }[this.vm().state]}`);
}
