import { Component, inject } from '@angular/core';
import { EffectsService } from './effects.service';

/**
 * Chimney (port of `doc/calendario-adviento-v2.html` lines 137-145): brick stack
 * with wick, flame and three staggered smoke puffs. Clickable: emits 💨 confetti
 * and `🔥 ¡Se enciende la chimenea!` through `EffectsService`.
 */
@Component({
  selector: 'app-chimney',
  templateUrl: './chimney.html',
  styleUrl: './chimney.css',
  host: { 'aria-label': 'Chimenea' },
})
export class Chimney {
  private readonly effects = inject(EffectsService);

  onClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    this.effects.confeti(x, y, ['💨', '☁️', '✨'], 10);
    this.effects.aviso('🔥 ¡Se enciende la chimenea!', x, Math.max(y - 30, 90));
  }
}
