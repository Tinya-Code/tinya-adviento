import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

/**
 * Minimal production action bar inside the Calendar Shell.
 *
 * Shows only `🎟️ Mis cupones` while on the calendar board, and a clean
 * back link to the calendar while on the wallet. Redundant `Calendario` and
 * `Inicio` prototype buttons are removed.
 */
@Component({
  selector: 'app-calendar-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './calendar-actions.html',
})
export class CalendarActionsComponent {
  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  readonly onWallet = computed(() => this.url().endsWith('/cupones'));
}
