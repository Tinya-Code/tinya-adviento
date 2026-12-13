import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { embedUrl, safeUrl } from './url';
import { VideoDayComponent } from '../features/public/shared/ui/cards/video';
import type { DayContent } from './campaign.types';

const video = (overrides: Partial<DayContent> = {}): DayContent => ({
  tipo: 'video',
  provider: 'youtube',
  videoUrl: '',
  texto: 'x',
  ...overrides,
});

describe('S4 security probes (video day)', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('embedUrl never leaves the three embed hosts (hostile inputs)', () => {
    expect(embedUrl('youtube', 'javascript:alert(1)')).toBe('');
    expect(embedUrl('youtube', 'data:text/html,<script>x</script>')).toBe('');
    expect(embedUrl('youtube', 'https://evil.com/watch?v=aqz-KE-bpKQ')).toBe('');
    expect(embedUrl('youtube', 'aqz-KE-bpKQ/../x')).toBe('');
    expect(embedUrl('facebook', 'https://fb.com/video/1')).toBe('');
    expect(embedUrl('vimeo' as never, 'https://vimeo.com/123')).toBe('');
    expect(embedUrl('tiktok', 'https://www.tiktok.com/@cafe/foto/7123456789012345678')).toBe('');
  });

  it('iframe src is never raw campaign text: foreign URL with youtube provider -> anchor fallback', () => {
    TestBed.configureTestingModule({ imports: [VideoDayComponent] });
    const fixture = TestBed.createComponent(VideoDayComponent);
    fixture.componentRef.setInput('content', video({ videoUrl: 'https://evil.com/x' }));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('iframe')).toBeNull();
    const a = el.querySelector('a.btn');
    expect(a?.getAttribute('href')).toBe('https://evil.com/x');
    expect(el.textContent).toContain('Ver video');
  });

  it('renders no iframe and no anchor when both embed and URL fail', () => {
    TestBed.configureTestingModule({ imports: [VideoDayComponent] });
    const fixture = TestBed.createComponent(VideoDayComponent);
    fixture.componentRef.setInput('content', video({ videoUrl: 'javascript:alert(1)' }));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('iframe')).toBeNull();
    expect(el.querySelector('a.btn')).toBeNull();
  });

  it('safeUrl rejects unsafe schemes', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('data:text/html,x')).toBe('');
    expect(safeUrl('https://ok.com/a')).toBe('https://ok.com/a');
  });
});
