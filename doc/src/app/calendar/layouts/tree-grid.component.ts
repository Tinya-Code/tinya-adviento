import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DayVM, DesignConfig, PickEvent } from '../../core/models';
import { elementWidth } from '../../core/element-width';
import { DayCellComponent } from '../day-cell.component';

@Component({
  selector: 'app-tree-grid', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'block' },
  imports: [DayCellComponent],
  template: `<div class="tablero flex flex-col items-center gap-(--sep)">
    <div class="text-5xl leading-none text-acento">★</div>
    @for (row of rows(); track $index) {
      <div class="flex w-full justify-center gap-(--sep)">
        @for (c of row; track c.d.day) {
          <button appDayCell class="aspect-square" [style.width]="boxWidth()" [vm]="c.d" [index]="c.i" (click)="pick.emit({ day: c.d.day, rect: $any($event.currentTarget).getBoundingClientRect() })"></button>
        }
      </div>
    }
    <div class="h-15 w-[14%] rounded-b-xl bg-[#6b4226]"></div>
  </div>`,
})
export class TreeGridComponent {
  days = input.required<DayVM[]>();
  design = input.required<DesignConfig>();
  pick = output<PickEvent>();
  width = elementWidth();
  /** Filas de 1,2,3… cajas, ordenadas de menor a mayor para formar la silueta del árbol. */
  rows = computed(() => {
    const list = this.days(), rows: { d: DayVM; i: number }[][] = []; let i = 0, n = 1;
    while (i < list.length) { rows.push(list.slice(i, i + n).map((d, k) => ({ d, i: i + k }))); i += n; n++; }
    return rows.sort((a, b) => a.length - b.length);
  });
  boxWidth = computed(() => { const max = Math.max(...this.rows().map(r => r.length), 5); return `calc((100% - var(--sep) * ${max - 1}) / ${max})`; });
}
