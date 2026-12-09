import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DayVM, DesignConfig, PickEvent } from '../../core/models';
import { elementWidth } from '../../core/element-width';
import { DayShapeComponent } from '../day-shape.component';
import { cellsPiece, generateTetris, mapPieces } from '../../core/grid-math';

@Component({
  selector: 'app-shapes-grid', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'block' },
  imports: [DayShapeComponent],
  template: `<div class="tablero mx-auto grid gap-0" [style.grid-template-columns]="'repeat(' + layout().width + ',1fr)'"
       [style.max-width.px]="side() * layout().width" [style.grid-auto-rows.px]="side()">
    @for (it of items(); track it.d.day; let i = $index) {
      <button appDayShape [vm]="it.d" [shape]="it.shape" [index]="i" (click)="pick.emit({ day: it.d.day, rect: $any($event.currentTarget).getBoundingClientRect() })"></button>
    }
  </div>`,
})
export class ShapesGridComponent {
  days = input.required<DayVM[]>();
  design = input.required<DesignConfig>();
  pick = output<PickEvent>();
  width = elementWidth();
  /** Tetris o mapa: ambos producen piezas de celdas sobre una grilla de N columnas. */
  layout = computed(() => {
    const d = this.design(), n = this.days().length;
    if (d.type === 'mapa') return mapPieces(d.map, n);
    const width = this.width() < 520 ? Math.min(d.tetrisColumns, 6) : d.tetrisColumns;
    return { pieces: generateTetris(n, width, d.seed), width };
  });
  items = computed(() => this.layout().pieces.slice(0, this.days().length).map((cells, i) => ({ d: this.days()[i], shape: cellsPiece(cells, this.design().gap) })));
  side = computed(() => Math.min(this.width() / this.layout().width, 110));
}
