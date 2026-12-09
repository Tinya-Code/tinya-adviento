import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SantaAnimComponent } from '../intro/animations/santa-anim.component';

/** Papá Noel como efecto: se crea dinámicamente desde InteractionService. */
@Component({
  selector: 'app-santa-fx', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, imports: [SantaAnimComponent],
  template: `<app-anim-santa [bubble]="phrase()" />`,
})
export class SantaFxComponent { phrase = input(''); }
