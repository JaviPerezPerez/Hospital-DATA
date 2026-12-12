/** Disposición arquitectónica del campus (1 unidad ≈ 10 m). */
export interface DeptLayout {
  id: string;
  pos: [number, number]; // x, z
  size: [number, number]; // ancho (x), fondo (z)
  floors: number;
  feature?: 'helipad' | 'canopy' | 'archive' | 'tower' | 'kids';
}

export const FLOOR_H = 0.72;

export const LAYOUT: DeptLayout[] = [
  { id: 'ADM', pos: [0, 5.5], size: [7.2, 4], floors: 3, feature: 'canopy' },
  { id: 'ARC', pos: [0, -2], size: [6.2, 4.2], floors: 2, feature: 'archive' },
  { id: 'URG', pos: [10, 5.5], size: [5.6, 4.4], floors: 2, feature: 'helipad' },
  { id: 'PED', pos: [-10, 5.5], size: [5.4, 4.4], floors: 3, feature: 'kids' },
  { id: 'CAR', pos: [10, -2.5], size: [4.6, 4.6], floors: 7, feature: 'tower' },
  { id: 'MIN', pos: [-10, -2.5], size: [5.2, 4.6], floors: 6 },
  { id: 'CIR', pos: [-5.2, -10.5], size: [6, 4.2], floors: 4 },
  { id: 'TRA', pos: [5.2, -10.5], size: [6, 4.2], floors: 4 },
];

export const layoutOf = (id: string) => LAYOUT.find((l) => l.id === id)!;
export const heightOf = (l: DeptLayout) => l.floors * FLOOR_H + 0.25;

/** Centro de cada flujo (todos convergen hacia Admisión y Archivo Central). */
export const HUB_ADM: [number, number, number] = [0, 1.2, 5.5];
export const HUB_ARC: [number, number, number] = [0, 0.8, -2];
