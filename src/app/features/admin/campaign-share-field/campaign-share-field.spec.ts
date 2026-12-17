import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { vi } from 'vitest';
import { CampaignShareFieldComponent } from './campaign-share-field';

describe('CampaignShareFieldComponent (multi-tenant-links S4)', () => {
  function setup(slugValue: string) {
    const fixture: ComponentFixture<CampaignShareFieldComponent> = TestBed.createComponent(
      CampaignShareFieldComponent,
    );
    const model = signal<Record<string, unknown>>({ slug: slugValue });
    const tree = TestBed.runInInjectionContext(() => form(model));
    fixture.componentRef.setInput('field', {
      key: 'slug',
      type: 'campaign-share',
      label: 'Enlace y QR del negocio',
      readonly: true,
    });
    fixture.componentRef.setInput('tree', tree);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('renders ${origin}/c/${slug}, SVG QR modules, and copies link on click', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const fixture = setup('cafe-sol');
    const el = fixture.nativeElement as HTMLElement;

    const link = el.querySelector('[data-testid="campaign-share-link"]') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe(`${location.origin}/c/cafe-sol`);

    const rects = el.querySelectorAll('[data-testid="campaign-share-qr"] rect');
    expect(rects.length).toBeGreaterThan(20);

    const copyBtn = el.querySelector('[data-testid="copy-share-link"]') as HTMLButtonElement;
    copyBtn.click();
    await Promise.resolve();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith(`${location.origin}/c/cafe-sol`);
    expect(copyBtn.textContent).toContain('¡Enlace copiado!');
  });

  it('shows fallback message when slug is empty', () => {
    const fixture = setup('');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="campaign-share-qr"]')).toBeNull();
    expect(el.textContent).toContain('Sin slug de campaña disponible');
  });
});
