import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { BusinessSelectorComponent } from './business-selector';

/**
 * Superadmin shell topbar: a `BusinessSelectorComponent` above a
 * `<router-outlet>` that renders the `shellRoutes` children.
 *
 * Mounted at the `/super` route (replacing `loadChildren: shellRoutes`)
 * while keeping the existing `canActivate` guards. The selector — and thus
 * the whole topbar — renders only for `superadmin`; it never appears on
 * `/admin`.
 */
@Component({
  standalone: true,
  selector: 'app-superadmin-topbar',
  imports: [RouterOutlet, BusinessSelectorComponent],
  templateUrl: './superadmin-topbar.html',
})
export class SuperadminTopbarComponent {
  readonly auth = inject(AuthService);
}
