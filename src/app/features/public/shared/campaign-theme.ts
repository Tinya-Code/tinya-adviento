import type { ThemeColors } from '../../../domain/campaign.types';

/**
 * Applies theme colors, layout tokens and document title to `:root`.
 * Accepts any source carrying the tokens — the campaign config or the
 * landing's own `LandingConfig`.
 */
export function applyCampaignTheme(
  config: { colores: ThemeColors; diseno: { separacion: number; radio: number } },
  title: string,
): void {
  const root = document.documentElement.style;
  for (const [key, value] of Object.entries(config.colores)) {
    root.setProperty(`--${key}`, value);
  }
  root.setProperty('--sep', `${config.diseno.separacion}px`);
  root.setProperty('--radio', `${config.diseno.radio}px`);
  if (title) {
    document.title = title;
  }
}
