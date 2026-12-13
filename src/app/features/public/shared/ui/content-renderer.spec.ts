import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CampaignStore } from '../../../../core/state/campaign.store';
import { CAMPAIGN_API } from '../../../../core/tokens';
import { MockCampaignApi } from '../../../../data/mocks/mock-campaign-api';
import { ContentRendererComponent } from './content-renderer';

describe('ContentRendererComponent', () => {
  const setup = async (overrides?: Record<string, unknown>) => {
    await TestBed.configureTestingModule({
      imports: [ContentRendererComponent],
      providers: [
        CampaignStore,
        { provide: CAMPAIGN_API, useValue: new MockCampaignApi(overrides) },
        provideRouter([]),
      ],
    }).compileComponents();

    await TestBed.inject(CampaignStore).load('aviento');
  };

  it('renders a mensaje (emoji, título, texto)', async () => {
    await setup();
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 2); // EJEMPLOS[1] = mensaje
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('¡Felices fiestas!');
    expect(text).toContain('Gracias por dejarnos ser parte de tu año.');
  });

  it('renders un enlace (título, texto, botón con href seguro)', async () => {
    await setup();
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 6); // EJEMPLOS[5] = enlace wa.me
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Reserva tu cita');
    expect(text).toContain('Escribir por WhatsApp');
    const a = (fixture.nativeElement as HTMLElement).querySelector('a.btn');
    expect(a?.getAttribute('href')).toBe('https://wa.me/');
  });

  it('renders un cupón (negocio, beneficio, condiciones, vencimiento; no dirección literal)', async () => {
    await setup();
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 1); // EJEMPLOS[0] = cupon Corte de cabello
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('✂️ Peluquería Estilo Norte');
    expect(text).toContain('20% OFF');
    expect(text).toContain('Corte de cabello');
    expect(text).toContain('No acumulable con otras promociones.');
    expect(text).toContain('Válido hasta el');
    // negocio.direccion is optional and absent from this campaign: nothing
    // renders instead of the literal "undefined".
    expect(text).not.toContain('undefined');
  });

  it('renders un enlace del día 6 como vínculo externo (YouTube), nunca iframe', async () => {
    await setup({
      dias: {
        6: {
          tipo: 'enlace',
          titulo: 'Nuestra tostión',
          url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
          texto: 'Reemplázalo por el video de tu negocio.',
        },
      } as any,
    });
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 6);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Nuestra tostión');
    expect(text).toContain('Reemplázalo por el video de tu negocio.');
    const a = (fixture.nativeElement as HTMLElement).querySelector('a.btn');
    expect(a?.getAttribute('href')).toBe('https://www.youtube.com/watch?v=aqz-KE-bpKQ');
    expect((fixture.nativeElement as HTMLElement).querySelector('iframe')).toBeNull();
  });

  it('renders un día video como reproductor embebido, nunca como vínculo (S4)', async () => {
    await setup({
      dias: {
        6: {
          tipo: 'video',
          titulo: 'Nuestro reel',
          provider: 'youtube',
          videoUrl: 'https://youtu.be/aqz-KE-bpKQ',
          texto: 'Míralo hasta el final.',
        },
      } as any,
    });
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 6);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const frame = el.querySelector('iframe');
    expect(frame?.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ');
    expect(el.querySelector('a.btn')).toBeNull();
    expect(el.textContent).toContain('Nuestro reel');
    expect(el.textContent).toContain('Míralo hasta el final.');
  });

  it('renders un enlace sin título sin <h3>', async () => {
    // `MockCampaignApi` deep-merges overrides over the seed, so a day with no
    // title must come from the seed itself: EJEMPLOS[7] is an enlace day
    // without `titulo` and lands on day 8.
    await setup();
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 8);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Foto de ejemplo: coloca tus trabajos o productos.');
    expect((fixture.nativeElement as HTMLElement).querySelector('h3')).toBeNull();
  });

  it('renders no anchor for a javascript: URL in an enlace day', async () => {
    await setup({
      dias: { 1: { tipo: 'enlace', url: 'javascript:alert(1)', texto: 'X' } as any },
    });
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 1);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('X');
    expect(text).not.toContain('javascript:');
    expect((fixture.nativeElement as HTMLElement).querySelector('a')).toBeNull();
  });
});
