import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IntroService } from './intro';
import { ModalService } from './modal';

/**
 * Public navigation.
 *
 * L2/L9 of doc/PLAN-FASES-ANGULAR.md §2 are gone: there is no "Configurar"
 * and no "Modo caja" here. The bar grows with the routes that exist:
 * "Ver bienvenida" lands in Fase 2, "Mis cupones" and "Calculadora" in Fase 3,
 * and "Entrar" (Fase 4) is the only way to reach `/login` — the public
 * routes never redirect there on their own.
 */
@Component({
  selector: 'app-public-nav',
  imports: [RouterLink],
  template: `
    <nav class="barra relative z-6 flex flex-wrap justify-center gap-2 p-3">
      <a class="btn btn-sec" routerLink="./">🏠 Inicio</a>
      <a class="btn" routerLink="./calendario">🗓️ Calendario</a>
      <a class="btn" routerLink="./cupones">🎟️ Mis cupones</a>
      <button class="btn btn-sec" (click)="modal.open({ kind: 'calculadora' })">
        🧮 Calculadora
      </button>
      <button class="btn btn-sec" (click)="intro.open()">✨ Ver bienvenida</button>
      <a class="btn" routerLink="/login">🔑 Entrar</a>
    </nav>
  `,
})
export class PublicNav {
  readonly intro = inject(IntroService);
  readonly modal = inject(ModalService);
}
