import { Component, input } from '@angular/core';

/**
 * Atomic/molecular step card used on the landing page (`#vista-inicio`).
 */
@Component({
  selector: 'app-ui-step-card',
  template: `
    <div class="rounded-2xl border border-white/15 bg-white/10 p-4 text-left">
      <div class="text-3xl">{{ icon() }}</div>
      <strong class="mt-1 block">{{ title() }}</strong>
      <span class="text-sm opacity-80">{{ description() }}</span>
    </div>
  `,
})
export class UiStepCard {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
