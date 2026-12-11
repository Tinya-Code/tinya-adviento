import { Component, input } from '@angular/core';

/** Santa loading animation pinned to the right edge with speech balloon. */
@Component({
  selector: 'app-santa-animation',
  templateUrl: './santa-animation.html',
})
export class SantaAnimationComponent {
  readonly globo = input('');
}
