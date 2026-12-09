import type { CampaignConfig } from '../../../domain/campaign.types';

/**
 * Applies campaign theme colors, layout tokens and document title to `:root`.
 */
export function applyCampaignTheme(config: CampaignConfig, title: string): void {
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
