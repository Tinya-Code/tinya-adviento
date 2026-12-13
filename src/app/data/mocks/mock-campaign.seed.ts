import type { CampaignConfig, DayContent } from '../../domain/campaign.types';

/** Sample content that rotates to fill the 31 available day slots. */
const EJEMPLOS: DayContent[] = [
  { tipo: 'cupon', titulo: 'Corte de cabello', beneficio: '20% OFF', discount: { type: 'percent', value: 20 }, condiciones: 'No acumulable con otras promociones.' },
  { tipo: 'mensaje', titulo: '¡Felices fiestas!', icono: '🎅', texto: 'Gracias por dejarnos ser parte de tu año.' },
  { tipo: 'enlace', titulo: 'Un video para ti', url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', texto: 'Reemplázalo por el video de tu negocio.' },
  { tipo: 'cupon', titulo: 'Cejas con tu corte', beneficio: 'GRATIS', discount: { type: 'free' }, condiciones: 'Válido al pagar un corte.' },
  { tipo: 'mensaje', titulo: 'Tip de cuidado', icono: '💇', texto: 'Usa protector térmico antes de planchar tu cabello.' },
  { tipo: 'enlace', titulo: 'Reserva tu cita', texto: 'Diciembre se llena rápido.', url: 'https://wa.me/', boton: 'Escribir por WhatsApp' },
  { tipo: 'cupon', titulo: 'Tratamiento capilar', beneficio: '2x1', discount: { type: 'nxm', buy: 2, pay: 1 }, condiciones: 'Ven acompañado. Previa cita.' },
  { tipo: 'enlace', url: 'https://picsum.photos/seed/navidad/600/400', texto: 'Foto de ejemplo: coloca tus trabajos o productos.' },
];

/**
 * Development seed — the cleaned port of the prototype's `CONFIG_INICIAL`.
 *
 * Differences from the HTML (doc/PLAN-FASES-ANGULAR.md §2):
 * - `unlockMode: 'todo'` replaces `modo: 'simulada'` + `fechaSimulada`: the
 *   whole calendar is open for development without faking the clock (L5/L6).
 * - `tema` selects the `TEMAS` preset palette; the `colores`, `redes`,
 *   `contacto` and `canje` groups are gone (S4/S6/S8). `negocio.direccion`
 *   is legacy read-only data; `negocio.prefijo` stays for coupon codes.
 */
export const CAMPAIGN_SEED: CampaignConfig = {
  negocio: { nombre: 'Peluquería Estilo Norte', logo: '✂️', prefijo: 'EN' },
  pagina: { titulo: 'Calendario de Adviento', subtitulo: 'Cada día una sorpresa para ti', pie: 'Promociones sujetas a las condiciones de cada cupón.' },
  tema: 'clasico',
  calendario: { totalDias: 12, fechaInicio: '2026-12-13', unlockMode: 'fecha' },
  diseno: {
    tipo: 'mosaico',
    icono: '🎁',
    columnas: 6,
    separacion: 12,
    radio: 14,
    mezclar: false,
    semilla: 7,
    mosaico: ['2x2', '1x1', '1x1', '1x2', '2x1', '1x1', '1x1', '1x1'],
    tetrisColumnas: 8,
    mapa: ['...AA...', '..BAAC..', '..BBCC..', '.DDEEFF.', '.DGEEHF.', 'IGGJJHHK', 'IIIJJKKK', '...LL...'],
  },
  intro: {
    activa: true,
    animacion: 'santa',
    globo: '¡Jo, jo, jo!',
    duracion: 6,
    frecuencia: 'siempre',
    mensajes: {
      antes: '{negocio} está preparando tus sorpresas. ¡Empezamos el {inicio}!',
      campana: '{negocio} tiene una sorpresa para ti hoy. Faltan {faltan} para Navidad.',
      navidad: '¡Feliz Navidad! De parte de toda la familia de {negocio}.',
      anioNuevo: '{negocio} te desea un próspero Año Nuevo. ¡Gracias por acompañarnos!',
      cualquier: 'En {negocio} siempre es un buen día para consentirte. ¡Qué alegría verte!',
    },
  },
  nieve: { activa: true, cantidad: 140, velocidad: 1, tamano: 2.5, viento: 0.3, color: '#ffffff' },
  dias: Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => [i + 1, { ...EJEMPLOS[i % EJEMPLOS.length] }]),
  ),
};

/** The slug the mock serves. Dev URL: `/c/aviento`. */
export const MOCK_SLUG = 'aviento';
