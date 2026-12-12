/** Palette commune aux usines et à la carte, volumes des halles et petits motifs de la carte. */
import type { CommodityId } from '@muchomoney/core';

export const ASPECT = 274 / 720;

export const INK = '#1b1a17';
export const PAPER = '#faf6ec';
export const PAPER2 = '#e9dfc6';
export const HAIR = '#cfc3a8';
export const LIT = '#f2c14e';
export const DARK = '#6c6457';
export const GREEN = '#4f8f45';
export const COATS = ['#2e5c8a', '#8a5a00', '#7a3413', '#1d6b35', '#6c6457', '#9b5de5', '#b0271d', '#3d3a33'];
export const SKINS = ['#f1d3b3', '#d9a877', '#a8744f', '#6f4a2f', '#f5dcc4'];

/** Couleur d'accent de chaque matière première (port de la capitale, gisements de la carte). */
export const COMMODITY_ACCENT: Record<CommodityId, string> = { oil: '#7a3413', lithium: '#2e5c8a', sugar: '#c77d8e', chips: '#1d6b35' };

export interface FactoryShape {
  halls: number;
  chimneys: number;
  tower: 0 | 1 | 2;
  flag: boolean;
}

export const SHAPES: FactoryShape[] = [
  { halls: 0, chimneys: 0, tower: 0, flag: false },
  { halls: 1, chimneys: 1, tower: 0, flag: false },
  { halls: 2, chimneys: 1, tower: 0, flag: false },
  { halls: 3, chimneys: 1, tower: 0, flag: false },
  { halls: 3, chimneys: 2, tower: 1, flag: false },
  { halls: 4, chimneys: 2, tower: 1, flag: false },
  { halls: 4, chimneys: 3, tower: 2, flag: false },
  { halls: 5, chimneys: 3, tower: 2, flag: false },
  { halls: 5, chimneys: 3, tower: 2, flag: true },
];

export function shapeOf(level: number): FactoryShape {
  return SHAPES[Math.max(0, Math.min(SHAPES.length - 1, level))];
}

export function Crate({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g>
      <rect x={x} y={y} width={10} height={10} fill={fill} stroke={INK} strokeWidth={0.8} />
      <path d={`M${x} ${y} L${x + 10} ${y + 10} M${x + 10} ${y} L${x} ${y + 10}`} stroke={INK} strokeWidth={0.4} opacity={0.6} />
    </g>
  );
}

/** Passant (pieds à l'origine). */
export function Person({ coat, skin }: { coat: string; skin: string }) {
  return (
    <g>
      <line x1={-1.6} y1={-4} x2={-2.2} y2={0} stroke={INK} strokeWidth={1.1} />
      <line x1={1.6} y1={-4} x2={2.2} y2={0} stroke={INK} strokeWidth={1.1} />
      <path d="M-3.6 -3.5 Q-4 -11 0 -11.5 Q4 -11 3.6 -3.5 Z" fill={coat} stroke={INK} strokeWidth={0.7} />
      <circle cx={0} cy={-14.3} r={2.8} fill={skin} stroke={INK} strokeWidth={0.7} />
    </g>
  );
}
