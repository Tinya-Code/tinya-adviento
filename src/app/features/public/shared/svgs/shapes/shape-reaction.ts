import { prefersReducedMotion, type EffectsService } from '../../../services/effects.service';

/** Ids of the tappable decorations, matching `FORMAS` in the prototype. */
export type ShapeId = 'rama' | 'regalo' | 'regalo2' | 'baston' | 'muerdago' | 'bola' | 'bola2' | 'media';

/** Bubble text, confetti emojis and Santa flag of one decoration (`Deco.tocar`). */
export interface ShapeReaction {
  readonly mensaje: string;
  readonly emojis: readonly string[];
  /** Gifts bring Santa instead of a floating bubble. */
  readonly santa: boolean;
}

/** Verbatim `Deco.tocar` table of `doc/calendario-adviento-v2.html`. */
export const SHAPE_REACTIONS: Record<ShapeId, ShapeReaction> = {
  rama: { mensaje: '🌲 ¡Cae nieve del pino!', emojis: ['❄️'], santa: false },
  regalo: { mensaje: '🎁 ¡Un regalito!', emojis: ['🎁', '⭐', '✨'], santa: true },
  regalo2: { mensaje: '🎁 ¡Sorpresa!', emojis: ['🎁', '💚', '✨'], santa: true },
  baston: { mensaje: '🍬 ¡Dulce Navidad!', emojis: ['🍬', '🍭'], santa: false },
  muerdago: { mensaje: '💋 ¡Bajo el muérdago… un beso!', emojis: ['💋', '❤️', '💕'], santa: false },
  bola: { mensaje: '✨ ¡Qué brillo!', emojis: ['✨', '🔔', '⭐'], santa: false },
  bola2: { mensaje: '❄️ ¡Qué bonita!', emojis: ['❄️', '✨'], santa: false },
  media: { mensaje: '🧦 ¡Cae un dulce!', emojis: ['🍬', '🍫', '🎁'], santa: false },
};

/** Swing the tapped shape once (port of the `s.animate` in `Deco.tocar`). */
export function wobble(el: Element | null): void {
  if (!el || prefersReducedMotion()) return;
  el.animate?.(
    [
      { transform: 'rotate(0)' },
      { transform: 'rotate(-12deg) scale(1.12)' },
      { transform: 'rotate(10deg) scale(1.06)' },
      { transform: 'rotate(0)' },
    ],
    { duration: 500 },
  );
}

/** Play the reaction of one decoration: swing, confetti and bubble/Santa. */
export function reaccionar(id: ShapeId, el: Element | null, effects: EffectsService): void {
  const reaction = SHAPE_REACTIONS[id];
  // Spec `Deco.tocar`: confetti at the centre, bubble at `r.top - 6`.
  const rect = el?.getBoundingClientRect() ?? null;
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;

  wobble(el);
  effects.confeti(x, y, reaction.emojis, 16);
  if (reaction.santa) effects.santa(reaction.mensaje);
  else effects.aviso(reaction.mensaje, x, rect ? rect.top - 6 : undefined);
}
