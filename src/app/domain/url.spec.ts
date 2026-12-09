import { describe, expect, it } from 'vitest';
import { safeUrl, safeHost } from './url';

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

describe('safeHost', () => {
  it('extracts the hostname of a valid URL', () => {
    expect(safeHost('https://wa.me/51999')).toBe('wa.me');
  });

  it('returns an empty string when the URL is not safe', () => {
    expect(safeHost('javascript:alert(1)')).toBe('');
  });
});
