import type { ThemeColors } from '../../../domain/campaign.types';

/**
 * Applies theme colors, layout tokens and document title to `:root`.
 * Accepts a resolved palette (`TEMAS[config.tema ?? 'clasico']` from the
 * campaign, or `LANDING_CONFIG.colores` from the landing page).
 */
export function applyCampaignTheme(
  theme: ThemeColors,
  diseno: { separacion: number; radio: number },
  title: string,
): void {
  const root = document.documentElement.style;
  for (const [key, value] of Object.entries(theme)) {
    root.setProperty(`--${key}`, value);
  }
  root.setProperty('--sep', `${diseno.separacion}px`);
  root.setProperty('--radio', `${diseno.radio}px`);
  if (title) {
    document.title = title;
  }
}
