import { describe, expect, it } from 'vitest';
import { embedUrl, safeUrl } from './url';

describe('safeUrl', () => {
  it('keeps http and https URLs', () => {
    expect(safeUrl('https://example.com/foto')).toBe('https://example.com/foto');
    expect(safeUrl('http://example.com')).toBe('http://example.com');
  });

  it('rejects javascript:, data: and other schemes', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('data:text/html,<script>x</script>')).toBe('');
    expect(safeUrl('vbscript:foo')).toBe('');
    expect(safeUrl('')).toBe('');
    expect(safeUrl(undefined)).toBe('');
  });

  it('trims surrounding whitespace', () => {
    expect(safeUrl('  https://example.com  ')).toBe('https://example.com');
  });
});

describe('embedUrl (S4)', () => {
  it('builds a YouTube nocookie player from a watch, short or bare id', () => {
    expect(embedUrl('youtube', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ')).toBe(
      'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
    );
    expect(embedUrl('youtube', 'https://youtu.be/aqz-KE-bpKQ')).toBe(
      'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
    );
    expect(embedUrl('youtube', 'https://www.youtube.com/shorts/aqz-KE-bpKQ')).toBe(
      'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
    );
    expect(embedUrl('youtube', 'aqz-KE-bpKQ')).toBe(
      'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
    );
  });

  it('builds a TikTok embed from a post URL or a bare id', () => {
    expect(embedUrl('tiktok', 'https://www.tiktok.com/@cafe/video/7123456789012345678')).toBe(
      'https://www.tiktok.com/embed/v2/7123456789012345678',
    );
    expect(embedUrl('tiktok', '7123456789012345678')).toBe(
      'https://www.tiktok.com/embed/v2/7123456789012345678',
    );
  });

  it('builds a Facebook player that wraps the original URL', () => {
    expect(embedUrl('facebook', 'https://www.facebook.com/cafe/videos/1234567890')).toBe(
      'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fcafe%2Fvideos%2F1234567890',
    );
  });

  it('returns empty for unknown providers, unsafe input and unrecognised links', () => {
    expect(embedUrl('vimeo' as never, '1234567890')).toBe('');
    expect(embedUrl('youtube', '')).toBe('');
    expect(embedUrl('youtube', undefined)).toBe('');
    expect(embedUrl('youtube', 'javascript:alert(1)')).toBe('');
    expect(embedUrl('youtube', 'https://example.com/watch?v=aqz-KE-bpKQ')).toBe('');
    expect(embedUrl('youtube', 'too-short')).toBe('');
    expect(embedUrl('tiktok', 'not a video id')).toBe('');
    expect(embedUrl('facebook', 'https://example.com/video/1')).toBe('');
  });
});
