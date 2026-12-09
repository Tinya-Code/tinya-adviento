import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CalendarGridComponent } from './calendar/calendar-grid.component';
import { DayVM, DesignConfig, PickEvent } from './core/models';
import { IntroScreenComponent } from './intro/intro-screen.component';
import { EffectsLayerComponent } from './interactions/effects-layer.component';
import { InteractionService } from './interactions/interaction.service';
import { SnowComponent } from './shared/snow.component';

/** Ejemplo de uso. Los días y el diseño vendrán de tu API; aquí van de mentira. */
@Component({
  selector: 'app-root', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalendarGridComponent, IntroScreenComponent, EffectsLayerComponent, SnowComponent],
  template: `
    <app-snow [config]="snow" />
    <app-effects-layer />
    @if (showIntro()) {
      <app-intro-screen businessName="Estilo Norte" message="¡Feliz Navidad!" animation="arbol" [duration]="6" (closed)="showIntro.set(false)" />
    }
    <main class="mx-auto max-w-[920px] p-4">
      <app-calendar-grid [days]="days" [design]="design" (pick)="open($event)" />
    </main>`,
})
export class AppComponent {
  private fx = inject(InteractionService);
  showIntro = signal(true);
  snow = { active: true, count: 90, color: '#fff', speed: 1, wind: .1, size: 2.4 };
  design: DesignConfig = { type: 'tetris', columns: 6, gap: 12, radius: 14, mosaic: ['2x2', '1x1', '1x1'], tetrisColumns: 8, seed: 7, map: [], };
  days: DayVM[] = Array.from({ length: 24 }, (_, i) => ({ day: i + 1, state: i < 3 ? 'abierta' : i < 8 ? 'libre' : 'bloqueada', icon: i < 8 ? '🎁' : '🔒', today: i === 7 }));
  open(e: PickEvent) { this.fx.dayOpened(['cupon', 'mensaje', 'imagen', 'video'][e.day % 4], e.rect); }
}
