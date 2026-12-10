import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignStore } from '../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../core/tokens';
import { MockCampaignApi } from '../../../data/mocks/mock-campaign-api';
import { EffectsService } from './effects.service';
import { SocialWallComponent } from './social-wall';

describe('SocialWallComponent (port of `tpl-red` + `Casa.iniciar`)', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [SocialWallComponent],
      providers: [
        CampaignStore,
        provideRouter([]),
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi() },
        EffectsService,
      ],
    }).compileComponents();

    await TestBed.inject(CampaignStore).load('aviento');
    const effects = TestBed.inject(EffectsService);
    const fixture = TestBed.createComponent(SocialWallComponent);
    fixture.detectChanges();
    return { effects, root: fixture.nativeElement as HTMLElement };
  };

  it('throws candy confetti when a network link is tapped', async () => {
    const { effects, root } = await setup();
    const link = root.querySelector('.redes a') as HTMLAnchorElement;

    expect(link).not.toBeNull();

    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);

    const confeti = effects.effects().filter((e) => e.kind === 'confeti');
    expect(confeti).toHaveLength(10);
    // One particle per emoji, cycling through the set.
    expect(new Set(confeti.flatMap((e) => e.emojis ?? []))).toEqual(
      new Set(['🍬', '🍫', '⭐']),
    );
    // The link still opens: the prototype only decorates the click.
    expect(event.defaultPrevented).toBe(false);
  });

  it('swings the link with the Web Animations API when it is available', async () => {
    const { root } = await setup();
    const link = root.querySelector('.redes a') as HTMLAnchorElement;
    let options: unknown;
    (link as unknown as { animate: (frames: unknown, opts: unknown) => void }).animate = (
      _frames,
      opts,
    ) => {
      options = opts;
    };

    link.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(options).toEqual({ duration: 700 });
  });
});
