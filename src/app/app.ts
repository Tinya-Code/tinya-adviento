import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NotificationService, Toast } from '@tinya-code/gas-admin-ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toast],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class AppComponent {
  readonly notifications = inject(NotificationService);
}
