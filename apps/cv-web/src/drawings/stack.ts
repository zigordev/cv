import { type Slab, seen, spotAt } from './isometry.ts';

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

export interface Floor {
  readonly across: number;
  readonly size: number;
  readonly corner: number;
  readonly logo: { readonly x: number; readonly y: number; readonly scale: number };
  readonly name?: { readonly x: number; readonly y: number; readonly size: number };
}

export interface Stack {
  readonly plates: readonly Layer[];
  readonly tiles: readonly Tile[];
  readonly floor: Floor;
}

export type Point = readonly [x: number, y: number, level: number];

const plateSize = 300;
const gap = 72;
const bottom = 20;
const sheet = 11;
const rise = 24;
const between = 12;

const floors: readonly Floor[] = [
  {
    across: 2,
    size: 144,
    corner: 14,
    logo: { x: 47, y: 32, scale: 50 / 40 },
    name: { x: 15, y: 127, size: 19 },
  },
  {
    across: 3,
    size: 92,
    corner: 11,
    logo: { x: 28, y: 17, scale: 36 / 40 },
    name: { x: 10, y: 81, size: 14 },
  },
  { across: 4, size: 66, corner: 9, logo: { x: 15, y: 15, scale: 36 / 40 } },
];

const mostTiles = 16;

const corners = [
  [4, plateSize - 4],
  [plateSize - 4, 4],
  [plateSize - 4, plateSize - 4],
] as const;

export function stackOf(layers: readonly Layer[]): Stack {
  const tiles = layers.flatMap(({ logo, ...layer }) =>
    logo === undefined ? [] : [{ ...layer, logo }]
  );
  const floor = floors.find(({ across }) => tiles.length <= across ** 2);
  if (floor === undefined) {
    throw new Error(`The stack carries up to ${mostTiles} tiles`);
  }
  return { plates: layers.filter(({ logo }) => logo === undefined), tiles, floor };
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

function fromTheFront({ across }: Floor): readonly (readonly [left: number, right: number])[] {
  return Array.from({ length: across ** 2 }, (_, cell): readonly [number, number] => [
    Math.floor(cell / across),
    cell % across,
  ]).sort(
    ([left, right], [otherLeft, otherRight]) =>
      left + right - (otherLeft + otherRight) ||
      Math.abs(otherLeft - otherRight) - Math.abs(left - right) ||
      otherLeft - left
  );
}

export function tileAt(floor: Floor, index: number, level: number, lift = 0): Slab {
  const { across, size, corner } = floor;
  const [left, right] = fromTheFront(floor)[index] ?? [0, 0];
  const spot = (steps: number) => (across - 1 - steps) * (size + between);
  return {
    x: spot(left),
    y: spot(right),
    width: size,
    depth: size,
    corner,
    level: level * gap + lift,
  };
}

export function middleOf(stack: Stack, id: string): readonly [x: number, y: number] {
  const level = levelOf(stack, id);
  const index = stack.tiles.findIndex((tile) => tile.id === id);
  const slab = index === -1 ? plateAt(level) : tileAt(stack.floor, index, level);
  return spotAt(slab.x + slab.width / 2, slab.y + slab.depth / 2, slab.level);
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

export function onTile(
  { x, y, level }: Slab,
  spot: { readonly x: number; readonly y: number }
): Point {
  return [x + spot.x, y + spot.y, level];
}

export { rise };
