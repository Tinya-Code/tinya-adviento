import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DayVM, DesignConfig, PickEvent } from '../../core/models';
import { elementWidth } from '../../core/element-width';
import { DayCellComponent } from '../day-cell.component';

@Component({
  selector: 'app-mosaic-grid', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'block' },
  imports: [DayCellComponent],
  template: `<div class="tablero grid grid-flow-dense gap-(--sep)" [style.grid-template-columns]="'repeat(' + cols() + ',1fr)'" [style.grid-auto-rows.px]="rowSize()">
    @for (d of days(); track d.day; let i = $index) {
      <button appDayCell [vm]="d" [index]="i" [style.grid-column]="spans()[i].col" [style.grid-row]="spans()[i].row" (click)="pick.emit({ day: d.day, rect: $any($event.currentTarget).getBoundingClientRect() })"></button>
    }
  </div>`,
})
export class MosaicGridComponent {
  days = input.required<DayVM[]>();
  design = input.required<DesignConfig>();
  pick = output<PickEvent>();
  width = elementWidth();
  cols = computed(() => Math.min(this.design().columns, this.width() < 520 ? 4 : 8));
  rowSize = computed(() => (this.width() - this.design().gap * (this.cols() - 1)) / this.cols());
  spans = computed(() => this.days().map((_, i) => {
    const p = this.design().mosaic, [w, h] = (p[i % p.length] || '1x1').split('x').map(Number);
    return { col: 'span ' + w, row: 'span ' + h };
  }));
}
