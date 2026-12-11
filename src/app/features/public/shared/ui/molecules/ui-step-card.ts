import { Component, input } from '@angular/core';

/**
 * Atomic/molecular step card used on the landing page (`#vista-inicio`).
 */
@Component({
  selector: 'app-ui-step-card',
  templateUrl: './ui-step-card.html',
})
export class UiStepCardComponent {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
