import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SantaAnimationComponent } from '../overlays/animations/santa-animation';

/**
 * Santa effect overlay component rendered inside `EffectsLayerComponent` when
 * opening a coupon day or tapping a gift ornament.
 */
@Component({
  selector: 'app-santa-fx',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SantaAnimationComponent],
  templateUrl: './santa-fx.html',
})
export class SantaFxComponent {
  readonly phrase = input('¡Jo, jo, jo!');
}
