import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DayVM } from '../core/models';
import { themeColor } from '../core/grid-math';

/** Casilla rectangular. Se usa como atributo sobre <button> para que el botón sea el elemento de la grilla. */
@Component({
  selector: 'button[appDayCell]', standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "casilla group relative flex min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-(--radio) bg-(--color) text-white shadow-lg inset-ring-2 inset-ring-white/20 transition before:absolute before:inset-y-0 before:left-[16%] before:w-2 before:bg-acento/55 after:absolute after:inset-x-0 after:top-[18%] after:h-2 after:bg-acento/55 hover:-translate-y-1 hover:-rotate-1 data-[estado=abierta]:bg-papel data-[estado=abierta]:text-(--color) data-[estado=abierta]:inset-ring-(--color) data-[estado=abierta]:before:hidden data-[estado=abierta]:after:hidden data-[estado=bloqueada]:brightness-70 data-[estado=bloqueada]:saturate-50 data-hoy:z-2 data-hoy:animate-latido data-hoy:drop-shadow-[0_0_10px_var(--acento)]",
    '[attr.data-dia]': 'vm().day', '[attr.data-estado]': 'vm().state',
    '[attr.data-hoy]': 'vm().today && vm().state !== "abierta" ? "" : null',
    '[style.--color]': 'color()', '[attr.aria-label]': 'label()',
  },
  template: `<span class="num relative z-1 font-navidad text-[clamp(1.3rem,4.5vw,2.4rem)] leading-none font-bold [text-shadow:0_2px_3px_#0009] group-data-[estado=abierta]:[text-shadow:none]">{{ vm().day }}</span><span class="estado relative z-1 text-[clamp(.85rem,2.5vw,1.3rem)] leading-none">{{ vm().icon }}</span>`,
})
export class DayCellComponent {
  vm = input.required<DayVM>();
  index = input(0);
  color = computed(() => themeColor(this.index()));
  label = computed(() => `Día ${this.vm().day}: ${{ abierta: 'abierto', libre: 'disponible', bloqueada: 'bloqueado' }[this.vm().state]}`);
}
