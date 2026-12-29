import { type Slab, seen } from './isometry.ts';

export interface Logo {
  readonly path: string;
  readonly fillRule: 'evenodd' | 'nonzero';
}

export interface Layer {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly href?: string | undefined;
  readonly logo?: Logo | undefined;
}

export interface Tile extends Layer {
  readonly logo: Logo;
}

export interface Stack {
  readonly plates: readonly Layer[];
  readonly tiles: readonly Tile[];
}

export type Point = readonly [x: number, y: number, level: number];

const plateSize = 300;
const tileSize = 144;
const gap = 72;
const bottom = 20;
const sheet = 11;
const rise = 24;

const spots = [
  [156, 156],
  [0, 156],
  [156, 0],
  [0, 0],
] as const;

const corners = [
  [4, plateSize - 4],
  [plateSize - 4, 4],
  [plateSize - 4, plateSize - 4],
] as const;

export const logoScale = 50 / 40;

export function stackOf(layers: readonly Layer[]): Stack {
  const tiles = layers.flatMap(({ logo, ...layer }) =>
    logo === undefined ? [] : [{ ...layer, logo }]
  );
  if (tiles.length > spots.length) {
    throw new Error(`The stack carries up to ${spots.length} tiles`);
  }
  return { plates: layers.filter(({ logo }) => logo === undefined), tiles };
}

export function levelOf({ plates }: Stack, id: string): number {
  const level = plates.findIndex((plate) => plate.id === id);
  return level === -1 ? plates.length : level;
}

export function frameOf({ plates }: Stack) {
  const above = plates.length * gap + rise + 12;
  return { x: -268, y: -above, width: 536, height: above + plateSize + 26 };
}

export function thicknessAt(level: number): number {
  return level === 0 ? bottom : sheet;
}

export function plateAt(level: number, lift = 0): Slab {
  return {
    x: 0,
    y: 0,
    width: plateSize,
    depth: plateSize,
    corner: 16,
    level: level * gap + lift,
  };
}

export function tileAt(index: number, level: number, lift = 0): Slab {
  const [x, y] = spots[index] ?? spots[0];
  return { x, y, width: tileSize, depth: tileSize, corner: 14, level: level * gap + lift };
}

export function postsOn({ level }: Slab, stretch = 0): readonly string[] {
  return corners.map(
    ([x, y]) => `M${seen(x, y, level)}L${seen(x, y, level + gap - sheet + stretch)}`
  );
}

export function plateNameOn({ depth, level }: Slab): Point {
  return [22, depth - 21, level];
}

export function plateNoteOn({ width, depth, level }: Slab): Point {
  return [width - 21, depth - 42, level];
}

export function tileNameOn({ x, y, depth, level }: Slab): Point {
  return [x + 15, y + depth - 17, level];
}

export function logoOn({ x, y, level }: Slab): Point {
  return [x + 47, y + 32, level];
}

export { rise };
