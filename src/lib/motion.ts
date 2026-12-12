import type { Transition } from 'framer-motion';

/** Tokens de movimiento compartidos (mismas curvas que index.css). */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;   // entradas y paneles
export const EASE_MOVE = [0.16, 1, 0.3, 1] as const;   // desplazamientos
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const; // bottom sheet

export const T = {
  /** Hover / micro-estados */
  micro: { duration: 0.16, ease: EASE_OUT } satisfies Transition,
  /** Popovers y menús: rápido, desde su disparador */
  pop: { duration: 0.18, ease: EASE_OUT } satisfies Transition,
  popExit: { duration: 0.12, ease: EASE_OUT } satisfies Transition,
  /** Paneles laterales y fichas */
  panel: { duration: 0.38, ease: EASE_OUT } satisfies Transition,
  panelExit: { duration: 0.24, ease: EASE_OUT } satisfies Transition,
  /** Bottom sheet móvil */
  sheet: { duration: 0.46, ease: EASE_DRAWER } satisfies Transition,
  sheetExit: { duration: 0.28, ease: EASE_DRAWER } satisfies Transition,
  /** Movimiento de elementos ya visibles (reordenación, barras) */
  move: { duration: 0.5, ease: EASE_MOVE } satisfies Transition,
  /** Cambio de vista 3D ↔ Ejecutiva */
  view: { duration: 0.24, ease: EASE_OUT } satisfies Transition,
  viewExit: { duration: 0.14, ease: EASE_OUT } satisfies Transition,
};
