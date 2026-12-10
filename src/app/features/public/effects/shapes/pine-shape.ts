import { Component, input } from '@angular/core';

/**
 * Top pine branches (one per side).
 */
@Component({
  selector: 'app-pine-shape',
  templateUrl: './pine-shape.html',
})
export class PineShapeComponent {
  readonly side = input.required<string>();
}
