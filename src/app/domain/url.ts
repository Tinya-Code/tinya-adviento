import type { VideoProvider } from './campaign.types';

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

/** YouTube ids are exactly 11 URL-safe chars; TikTok ids are a digit run. */
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const TT_ID = /^\d{15,25}$/;

/** Parsed `http(s)` URL, or null when the value is not a usable absolute URL. */
function parse(value: string | undefined | null): URL | null {
  const url = safeUrl(value);
  if (!url) return null;
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function hostOf(parsed: URL): string {
  return parsed.hostname.replace(/^www\./, '');
}

/** YouTube: bare id, `youtu.be/<id>`, `watch?v=`, `/shorts/`, `/embed/`, `/live/`. */
function youtubeId(raw: string): string {
  const value = raw.trim();
  if (YT_ID.test(value)) return value;
  const parsed = parse(value);
  if (!parsed) return '';
  const host = hostOf(parsed);
  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    return YT_ID.test(id) ? id : '';
  }
  if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'youtube-nocookie.com') {
    return '';
  }
  const fromQuery = parsed.searchParams.get('v');
  if (fromQuery && YT_ID.test(fromQuery)) return fromQuery;
  const segments = parsed.pathname.split('/').filter(Boolean);
  const id =
    segments.length >= 2 && ['shorts', 'embed', 'live'].includes(segments[0])
      ? segments[1]
      : '';
  return YT_ID.test(id) ? id : '';
}

/** TikTok: bare digit id or `tiktok.com/@user/video/<id>`. */
function tiktokId(raw: string): string {
  const value = raw.trim();
  if (TT_ID.test(value)) return value;
  const parsed = parse(value);
  if (!parsed || hostOf(parsed) !== 'tiktok.com') return '';
  const match = parsed.pathname.match(/\/video\/(\d{15,25})/);
  return match ? match[1] : '';
}

/** Facebook needs the original URL: its player takes `href`, not an id. */
function facebookVideo(raw: string): string | null {
  const url = safeUrl(raw);
  const parsed = parse(url);
  if (!parsed) return null;
  const host = hostOf(parsed);
  return host === 'facebook.com' || host === 'fb.watch' ? url : null;
}

/**
 * Embed URL for a `tipo: 'video'` day (S4), or `''` when it cannot be built.
 *
 * Returns '' — never a partially-constructed or foreign URL — so callers can
 * render a plain fallback link instead of an unusable player. Unknown
 * providers, unsafe schemes and links from another host all collapse to ''.
 */
export function embedUrl(
  provider: VideoProvider,
  value: string | undefined | null,
): string {
  const raw = (value ?? '').trim();
  if (!raw) return '';

  switch (provider) {
    case 'youtube': {
      const id = youtubeId(raw);
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : '';
    }
    case 'tiktok': {
      const id = tiktokId(raw);
      return id ? `https://www.tiktok.com/embed/v2/${id}` : '';
    }
    case 'facebook': {
      const url = facebookVideo(raw);
      return url
        ? `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}`
        : '';
    }
    default:
      return '';
  }
}
