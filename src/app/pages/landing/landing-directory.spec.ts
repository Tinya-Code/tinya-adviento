import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CAMPAIGN_API } from '../../core/tokens';
import { CampaignStore } from '../../core/state/campaign.store';
import { LandingPageComponent } from './landing-page';

describe('LandingPageComponent directory (multi-tenant-links S3+S6)', () => {
  async function setup(slug: string | null, liveItems = [{ slug: 'cafe-sol', nombre: 'Café Sol', logo: '☕' }]) {
    const listLive = vi.fn().mockResolvedValue(liveItems);
    const loadSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter([]),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(slug ? { slug } : {}) },
            paramMap: of(convertToParamMap(slug ? { slug } : {})),
          },
        },
        {
          provide: CAMPAIGN_API,
          useValue: { getBySlug: vi.fn(), openDay: vi.fn(), listLive },
        },
        { provide: CampaignStore, useValue: { load: loadSpy } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<LandingPageComponent> = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, listLive, loadSpy };
  }

  it('at / lists live businesses linking to /c/:slug without calling CampaignStore', async () => {
    const { fixture, listLive, loadSpy } = await setup(null, [
      { slug: 'cafe-sol', nombre: 'Café Sol', logo: '☕' },
      { slug: 'mia-beauty', nombre: 'Mia Beauty', logo: '💄' },
    ]);
    const el = fixture.nativeElement as HTMLElement;

    expect(listLive).toHaveBeenCalledOnce();
    expect(loadSpy).not.toHaveBeenCalled();

    const links = Array.from(el.querySelectorAll('[data-testid="business-directory"] a'));
    expect(links).toHaveLength(2);
    expect(links[0].getAttribute('href')).toBe('/c/cafe-sol');
    expect(links[0].textContent).toContain('Café Sol');
    expect(links[1].getAttribute('href')).toBe('/c/mia-beauty');
  });

  it('at /c/:slug hides the directory, renders the business brand, applies tema, and shows the client login CTA without CampaignStore', async () => {
    const getBySlug = vi.fn().mockResolvedValue({
      id: 'c_cafe',
      slug: 'cafe-sol',
      status: 'live',
      config: {
        tema: 'dulce',
        negocio: { nombre: 'Café Sol', logo: '☕' },
      },
      openedDays: [],
    });
    const listLive = vi.fn().mockResolvedValue([]);
    const loadSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter([]),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ slug: 'cafe-sol' }) },
            paramMap: of(convertToParamMap({ slug: 'cafe-sol' })),
          },
        },
        {
          provide: CAMPAIGN_API,
          useValue: { getBySlug, openDay: vi.fn(), listLive },
        },
        { provide: CampaignStore, useValue: { load: loadSpy } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<LandingPageComponent> = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(listLive).not.toHaveBeenCalled();
    expect(loadSpy).not.toHaveBeenCalled();
    expect(getBySlug).toHaveBeenCalledWith('cafe-sol');
    expect(el.querySelector('[data-testid="business-directory"]')).toBeNull();
    const brandHeading = el.querySelector('[data-testid="business-brand-name"]');
    expect(brandHeading?.tagName).toBe('H1');
    expect(brandHeading?.textContent).toContain('Café Sol');
    expect(document.documentElement.style.getPropertyValue('--fondo1')).toBe('#a3243b');
    expect(el.textContent).toContain('☕');
    expect(el.textContent).toContain('Abrir mi calendario');
  });

  it('at /c/:slug renders an <img> tag when the business logo is an image URL', async () => {
    const getBySlug = vi.fn().mockResolvedValue({
      id: 'c_cafe',
      slug: 'cafe-sol',
      status: 'live',
      config: {
        negocio: { nombre: 'Café Sol', logo: 'https://example.com/logo.png' },
      },
      openedDays: [],
    });

    await TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter([]),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ slug: 'cafe-sol' }) },
            paramMap: of(convertToParamMap({ slug: 'cafe-sol' })),
          },
        },
        {
          provide: CAMPAIGN_API,
          useValue: { getBySlug, openDay: vi.fn(), listLive: vi.fn() },
        },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<LandingPageComponent> = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const img = el.querySelector('#vista-inicio img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toBe('https://example.com/logo.png');
  });
});
