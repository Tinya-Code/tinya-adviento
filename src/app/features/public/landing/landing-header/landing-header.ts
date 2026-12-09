import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { UiButton } from '../../../../shared/ui/atoms';

/**
 * Simple landing header: business logo on the left and "Ingresar" button on the right.
 */
@Component({
  selector: 'app-landing-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiButton],
  template: `
    <header class="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4">
      <div class="flex items-center gap-2.5">
        <span class="text-3xl leading-none" aria-hidden="true">{{ logo() }}</span>
        @if (brandName()) {
          <span class="text-sm font-bold tracking-wider text-acento uppercase">{{ brandName() }}</span>
        }
      </div>
      <app-ui-button variant="secondary" size="md" (click)="loginClick.emit()">
        🔑 Ingresar
      </app-ui-button>
    </header>
  `,
})
export class LandingHeaderComponent {
  readonly logo = input('🎄');
  readonly brandName = input('');
  readonly loginClick = output<void>();
}
