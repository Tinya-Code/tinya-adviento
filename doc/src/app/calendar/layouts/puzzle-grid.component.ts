import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DayVM, DesignConfig, PickEvent } from '../../core/models';
import { elementWidth } from '../../core/element-width';
import { DayShapeComponent } from '../day-shape.component';
import { puzzlePiece } from '../../core/grid-math';

@Component({
  selector: 'app-puzzle-grid', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'block' },
  imports: [DayShapeComponent],
  template: `<div class="tablero grid gap-0 p-[6%]" [style.grid-template-columns]="'repeat(' + cols() + ',1fr)'">
    @for (it of items(); track it.d.day) {
      <button appDayShape style="aspect-ratio:1" [vm]="it.d" [shape]="it.shape" [index]="it.color" (click)="pick.emit({ day: it.d.day, rect: $any($event.currentTarget).getBoundingClientRect() })"></button>
    }
  </div>`,
})
export class PuzzleGridComponent {
  days = input.required<DayVM[]>();
  design = input.required<DesignConfig>();
  pick = output<PickEvent>();
  width = elementWidth();
  cols = computed(() => Math.min(this.design().columns, this.width() < 520 ? 4 : 8));
  items = computed(() => this.days().map((d, i) => ({
    d, shape: puzzlePiece(i, this.cols(), this.days().length),
    color: (Math.floor(i / this.cols()) + i % this.cols()) % 2,
  })));
}
