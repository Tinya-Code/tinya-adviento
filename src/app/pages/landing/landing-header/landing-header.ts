import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { UiButtonComponent } from '../../../features/public/shared/ui/atoms';

/**
 * Simple landing header: business logo on the left and "Ingresar" button on the right.
 */
@Component({
  selector: 'app-landing-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiButtonComponent],
  templateUrl: './landing-header.html',
})
export class LandingHeaderComponent {
  readonly logo = input('🎄');
  readonly brandName = input('');
  readonly loginClick = output<void>();
}
