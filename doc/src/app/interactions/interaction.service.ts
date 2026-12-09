import { ApplicationRef, ComponentRef, EnvironmentInjector, Injectable, createComponent, inject, signal } from '@angular/core';
import { SantaFxComponent } from './santa-fx.component';

const BUBBLE = 'fixed w-max max-w-[min(86vw,360px)] -translate-x-1/2 -translate-y-full origin-bottom animate-globo rounded-3xl bg-white px-5 py-3 text-center font-navidad text-2xl font-bold text-red-700 shadow-xl after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-x-10 after:border-t-14 after:border-x-transparent after:border-t-white';
const TOUCH: Record<string, [string, string[]]> = {
  regalo: ['🎁 ¡Un regalito!', ['🎁', '⭐', '✨']], regalo2: ['🎁 ¡Sorpresa!', ['🎁', '💚', '✨']],
  baston: ['🍬 ¡Dulce Navidad!', ['🍬', '🍭']], bola: ['✨ ¡Qué brillo!', ['✨', '🔔', '⭐']], bola2: ['❄️ ¡Qué bonita!', ['❄️', '✨']],
  media: ['🧦 ¡Cae un dulce!', ['🍬', '🍫', '🎁']], muerdago: ['💋 ¡Bajo el muérdago… un beso!', ['💋', '❤️', '💕']], rama: ['🌲 ¡Cae nieve del pino!', ['❄️']],
  chimenea: ['🔥 ¡Se enciende la chimenea!', ['💨', '☁️', '✨']],
};
const SNOWMAN = ['¡Jo jo jo! ❄️', '¡Qué frío! 🥶', '¿Tienes una zanahoria? 🥕', '¡Feliz Navidad! 🎄', '¡No me derritas! ☃️'];
const DAY_EVENTS: Record<string, ('confetti' | 'snow' | 'party' | 'sleigh')[]> = {
  cupon: ['confetti'], mensaje: ['snow'], video: ['party', 'confetti'], imagen: ['confetti', 'sleigh'], enlace: ['party', 'confetti'],
};
const DAY_TEXT: Record<string, string> = { mensaje: '💌 ¡Un mensaje para ti!', video: '🎬 ¡Un video para ti!', imagen: '🖼️ ¡Mira esto!', enlace: '🔗 ¡Hay algo más para ti!' };

/**
 * Efectos y reacciones de la interfaz. No conoce cupones ni calendario:
 * cualquier componente le pide "confeti aquí", "burbuja allá" o "Papá Noel dice…".
 * Dibuja sobre <app-effects-layer> (capa popover, visible incluso sobre un <dialog>).
 */
@Injectable({ providedIn: 'root' })
export class InteractionService {
  private env = inject(EnvironmentInjector); private appRef = inject(ApplicationRef);
  private layer?: HTMLElement; private santaRef?: ComponentRef<SantaFxComponent>;
  /** Para que otros componentes reaccionen: copos extra y luces en modo fiesta. */
  readonly snowBoost = signal(0);
  readonly partyMode = signal(false);

  attach(layer: HTMLElement) { this.layer = layer; }
  private show() { try { this.layer?.hidePopover(); this.layer?.showPopover(); } catch { /* sin soporte */ } }
  private drop(el: HTMLElement) { el.remove(); if (!this.layer?.children.length) try { this.layer?.hidePopover(); } catch { /* */ } }

  private fly(text: string, x: number, y: number, size: string, ms: number, frames: Keyframe[], easing = 'cubic-bezier(.2,.7,.3,1)') {
    if (!this.layer) return;
    const s = document.createElement('span'); s.textContent = text; s.className = 'fixed select-none';
    Object.assign(s.style, { left: x + 'px', top: y + 'px', fontSize: size });
    this.layer.append(s); this.show();
    s.animate(frames, { duration: ms, easing, fill: 'forwards' }).onfinish = () => this.drop(s);
  }

  /** Burbuja de diálogo (la misma de Papá Noel) encima del punto (x, y). */
  bubble(text: string, x = innerWidth / 2, y = 130) {
    if (!this.layer) return;
    const d = document.createElement('div'); d.textContent = text; d.className = BUBBLE;
    Object.assign(d.style, { left: Math.min(Math.max(x, 120), innerWidth - 120) + 'px', top: Math.max(y, 70) + 'px', animationDelay: '0s' });
    this.layer.append(d); this.show();
    d.animate([{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 2800 }).onfinish = () => this.drop(d);
  }

  confetti(x: number, y: number, list = ['🎉', '⭐', '🎁', '❄️', '✨', '🔔'], n = 26) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 180, dx = Math.cos(a) * d, dy = Math.sin(a) * d - 60;
      this.fly(list[i % list.length], x, y, 16 + Math.random() * 18 + 'px', 900 + Math.random() * 700, [
        { transform: 'translate(0,0) scale(.3)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${Math.random() * 540 - 270}deg)`, opacity: 1, offset: .6 },
        { transform: `translate(${dx * 1.1}px,${dy + 220}px) scale(.8)`, opacity: 0 }]);
    }
  }
  sleigh() {
    const y = innerHeight * .1 + Math.random() * innerHeight * .15;
    this.fly('🦌🦌🛷🎅', -240, y, '44px', 4200, [{ transform: 'translateX(0) rotate(4deg)' }, { transform: `translateX(${innerWidth + 480}px) rotate(-4deg)` }], 'linear');
  }
  snow(ms = 3500) { this.snowBoost.set(320); setTimeout(() => this.snowBoost.set(0), ms); }
  party(ms = 3500) { this.partyMode.set(true); setTimeout(() => this.partyMode.set(false), ms); }

  /** Papá Noel asoma por la derecha y dice una frase corta. */
  santa(phrase: string) {
    if (!this.layer) return;
    this.santaRef?.destroy();
    const ref = createComponent(SantaFxComponent, { environmentInjector: this.env });
    ref.setInput('phrase', phrase); this.appRef.attachView(ref.hostView); ref.changeDetectorRef.detectChanges();
    this.layer.append(ref.location.nativeElement); this.show(); this.santaRef = ref;
    setTimeout(() => ref.location.nativeElement.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => { ref.destroy(); this.drop(this.layer!); if (this.santaRef === ref) this.santaRef = undefined; }, 4200);
  }

  /** Se llama justo después de abrir un día por primera vez. `type` = mensaje | imagen | video | enlace | cupon. */
  dayOpened(type: string, rect?: DOMRect) {
    const x = rect ? rect.left + rect.width / 2 : innerWidth / 2, y = rect ? rect.top + rect.height / 2 : innerHeight / 2;
    for (const e of DAY_EVENTS[type] ?? ['confetti']) e === 'confetti' ? this.confetti(x, y) : this[e]();
    if (type === 'cupon') this.santa('¡Jo, jo, jo! 🎟️'); else this.bubble(DAY_TEXT[type] ?? '🎁 ¡Sorpresa!', x, Math.max(y - 70, 90));
  }

  /** Reacción al tocar un elemento decorativo (id de DECOR_ITEMS, 'chimenea' o 'muneco'). */
  touch(id: string, el: Element) {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg) scale(1.12)' }, { transform: 'rotate(10deg) scale(1.06)' }, { transform: 'rotate(0)' }], { duration: 500 });
    if (id === 'muneco') { this.confetti(x, y, ['❄️'], 12); return this.bubble(SNOWMAN[Math.floor(Math.random() * SNOWMAN.length)], x, y - 60); }
    const [text, list] = TOUCH[id] ?? ['✨', ['✨']];
    this.confetti(x, y, list, id === 'chimenea' ? 10 : 16);
    id.startsWith('regalo') ? this.santa(text) : this.bubble(text, x, r.top - 6);
  }
}
