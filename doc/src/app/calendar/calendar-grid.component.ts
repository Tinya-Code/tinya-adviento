import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DayVM, DesignConfig, PickEvent } from '../core/models';
import { ClassicGridComponent } from './layouts/classic-grid.component';
import { MosaicGridComponent } from './layouts/mosaic-grid.component';
import { TreeGridComponent } from './layouts/tree-grid.component';
import { PuzzleGridComponent } from './layouts/puzzle-grid.component';
import { ShapesGridComponent } from './layouts/shapes-grid.component';

/** Elige el diseño según design.type. Para agregar uno: crear el layout y añadir un @case. */
@Component({
  selector: 'app-calendar-grid', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ClassicGridComponent, MosaicGridComponent, TreeGridComponent, PuzzleGridComponent, ShapesGridComponent],
  host: { class: 'block', '[style.--sep.px]': 'design().gap', '[style.--radio.px]': 'design().radius' },
  template: `
    @switch (design().type) {
      @case ('mosaico') { <app-mosaic-grid [days]="days()" [design]="design()" (pick)="pick.emit($event)" /> }
      @case ('arbol') { <app-tree-grid [days]="days()" [design]="design()" (pick)="pick.emit($event)" /> }
      @case ('rompecabezas') { <app-puzzle-grid [days]="days()" [design]="design()" (pick)="pick.emit($event)" /> }
      @case ('tetris') { <app-shapes-grid [days]="days()" [design]="design()" (pick)="pick.emit($event)" /> }
      @case ('mapa') { <app-shapes-grid [days]="days()" [design]="design()" (pick)="pick.emit($event)" /> }
      @default { <app-classic-grid [days]="days()" [design]="design()" (pick)="pick.emit($event)" /> }
    }`,
})
export class CalendarGridComponent {
  days = input.required<DayVM[]>();
  design = input.required<DesignConfig>();
  pick = output<PickEvent>();
}
