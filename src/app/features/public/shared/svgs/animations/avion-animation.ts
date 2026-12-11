import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Paper plane dashed-route loading animation with `<animateMotion>`. */
@Component({
  selector: 'app-avion-animation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './avion-animation.html',
})
export class AvionAnimationComponent {}
