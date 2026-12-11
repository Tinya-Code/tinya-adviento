import { describe, expect, it } from 'vitest';
import { safeUrl } from './url';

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

