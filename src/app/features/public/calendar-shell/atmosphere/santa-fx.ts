import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SantaAnimationComponent } from '../../loading-screens/animations/santa-animation';

/**
 * Santa effect overlay component rendered inside `EffectsLayer` when
 * opening a coupon day or tapping a gift ornament.
 */
@Component({
  selector: 'app-santa-fx',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SantaAnimationComponent],
  template: `<app-santa-animation [globo]="phrase()" />`,
})
export class SantaFxComponent {
  readonly phrase = input('¡Jo, jo, jo!');
}
