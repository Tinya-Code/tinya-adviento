import { TestBed } from '@angular/core/testing';
import { VideoDayComponent } from './video';

describe('VideoDayComponent', () => {
  const setup = async (url: string) => {
    await TestBed.configureTestingModule({ imports: [VideoDayComponent] }).compileComponents();
    const fixture = TestBed.createComponent(VideoDayComponent);
    fixture.componentRef.setInput('content', { tipo: 'video', titulo: 'Un video', url, texto: 'T' });
    fixture.detectChanges();
    return fixture;
  };

  it('picks the YouTube nocookie embed', async () => {
    const fixture = await setup('https://www.youtube.com/watch?v=aqz-KE-bpKQ');
    expect(fixture.componentInstance.embedSrc()).toBe('https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ');
  });

  it('renders an iframe for an embed video', async () => {
    const fixture = await setup('https://www.youtube.com/watch?v=aqz-KE-bpKQ');
    const iframe = (fixture.nativeElement as HTMLElement).querySelector('iframe');
    expect(iframe).not.toBeNull();
    const v = fixture.componentInstance;
    // eslint-disable-next-line no-console
    console.log('iframeEl type:', typeof v.iframeEl(), 'isElement:', v.iframeEl() instanceof HTMLElement, 'el:', v.iframeEl());
    const dom = (fixture.nativeElement as HTMLElement).querySelector('iframe');
    expect(dom?.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ');
  });
});
