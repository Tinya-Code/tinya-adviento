import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DayVM, DesignConfig, PickEvent } from '../../core/models';
import { elementWidth } from '../../core/element-width';
import { DayCellComponent } from '../day-cell.component';

@Component({
  selector: 'app-classic-grid', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'block' },
  imports: [DayCellComponent],
  template: `<div class="tablero grid gap-(--sep)" [style.grid-template-columns]="'repeat(' + cols() + ',1fr)'">
    @for (d of days(); track d.day; let i = $index) {
      <button appDayCell class="aspect-square" [vm]="d" [index]="i" (click)="pick.emit({ day: d.day, rect: $any($event.currentTarget).getBoundingClientRect() })"></button>
    }
  </div>`,
})
export class ClassicGridComponent {
  days = input.required<DayVM[]>();
  design = input.required<DesignConfig>();
  pick = output<PickEvent>();
  width = elementWidth();
  cols = computed(() => Math.min(this.design().columns, this.width() < 520 ? 4 : 8));
}
