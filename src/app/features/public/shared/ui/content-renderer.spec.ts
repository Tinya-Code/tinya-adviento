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

  it('renders una imagen (src seguro y alt)', async () => {
    await setup();
    const fixture = TestBed.createComponent(ContentRendererComponent);
    // EJEMPLOS[7] is imagen -> dia 8 (1-based: i+1 where i%8==7 => dia 8)
    fixture.componentRef.setInput('dia', 8);
    fixture.detectChanges();

    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://picsum.photos/seed/navidad/600/400');
    expect(img?.getAttribute('alt')).toContain('Foto de ejemplo');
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

  it('renders un video (YouTube → nocookie embed)', async () => {
    await setup({ dias: { 1: { tipo: 'video', titulo: 'Un video', url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', texto: 'T' } } as any });
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 1);
    fixture.detectChanges();

    const iframe = (fixture.nativeElement as HTMLElement).querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ');
    expect(iframe?.getAttribute('title')).toBe('Un video');
  });

  it('renders un cupón (negocio, beneficio, condiciones, vencimiento, dirección)', async () => {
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
    expect(text).toContain('Av. Los Pinos 123');
  });

  it('renders nothing unsafe for a javascript: URL (imagen)', async () => {
    await setup({ dias: { 1: { tipo: 'imagen', url: 'javascript:alert(1)', texto: 'X' } as any } });
    const fixture = TestBed.createComponent(ContentRendererComponent);
    fixture.componentRef.setInput('dia', 1);
    fixture.detectChanges();

    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('src')).toBe('');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('javascript:');
  });
});
