export type DayState = 'abierta' | 'libre' | 'bloqueada';
/** Lo único que la grilla necesita saber de un día. Quien use el componente decide el estado. */
export interface DayVM { day: number; state: DayState; icon: string; today: boolean; }
export interface PickEvent { day: number; rect: DOMRect; }

export type LayoutType = 'clasico' | 'mosaico' | 'arbol' | 'rompecabezas' | 'tetris' | 'mapa';
export interface DesignConfig {
  type: LayoutType; columns: number; gap: number; radius: number;
  mosaic: string[];        // patrón ["2x2","1x1",...]
  tetrisColumns: number; seed: number;
  map: string[];           // filas de texto; cada letra = una pieza
}

export type IntroAnimation = 'santa' | 'galleta' | 'avion' | 'regalo' | 'arbol';
