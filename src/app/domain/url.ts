/**
 * URL validation for campaign data (port of the prototype's `urlSegura`).
 *
 * Campaign content comes from the API, so anything rendered as `href`,
 * `src` or an embed must be plain http(s). Everything else collapses to
 * an empty string, which callers render as "no link".
 */
export function safeUrl(url: string | undefined | null): string {
  const value = (url ?? '').trim();
  return /^https?:\/\//i.test(value) ? value : '';
}

/** Hostname of a safe URL (used for display), or '' when unsafe/invalid. */
export function safeHost(url: string | undefined | null): string {
  const value = safeUrl(url);
  if (!value) return '';
  try {
    return new URL(value).hostname;
  } catch {
    return '';
  }
}
