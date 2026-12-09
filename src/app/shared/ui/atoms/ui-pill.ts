import { Component } from '@angular/core';

/**
 * Dashed-border accent pill (used for date ranges and countdown counters).
 */
@Component({
  selector: 'app-ui-pill',
  template: `
    <span class="inline-block rounded-full border border-dashed border-acento px-3.5 py-1 text-sm">
      <ng-content />
    </span>
  `,
})
export class UiPill {}
