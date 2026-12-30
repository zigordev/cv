export interface Slab {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly depth: number;
  readonly corner: number;
  readonly level: number;
}

export const slope = Math.cos(Math.PI / 6);

export function short(value: number): number {
  return Math.round(value * 100) / 100;
}

export function spotAt(x: number, y: number, level = 0): readonly [number, number] {
  return [(x - y) * slope, (x + y) / 2 - level];
}

export function seen(x: number, y: number, level = 0): string {
  const [across, down] = spotAt(x, y, level);
  return `${short(across)} ${short(down)}`;
}

export function widthOf(width: number, depth: number): number {
  return (width + depth) * slope;
}

export function topOf({ x, y, width, depth, corner, level }: Slab): string {
  const at = (right: number, front: number) => seen(x + right, y + front, level);
  return [
    `M${at(corner, 0)}`,
    `L${at(width - corner, 0)}`,
    `Q${at(width, 0)} ${at(width, corner)}`,
    `L${at(width, depth - corner)}`,
    `Q${at(width, depth)} ${at(width - corner, depth)}`,
    `L${at(corner, depth)}`,
    `Q${at(0, depth)} ${at(0, depth - corner)}`,
    `L${at(0, corner)}`,
    `Q${at(0, 0)} ${at(corner, 0)}Z`,
  ].join('');
}

export function sideOf({ x, y, width, depth, corner, level }: Slab, thickness: number): string {
  const at = (right: number, front: number, down = 0) => seen(x + right, y + front, level - down);
  const left = (down = 0) => at(corner / 4, depth - corner / 4, down);
  const right = (down = 0) => at(width - corner / 4, corner / 4, down);
  return [
    `M${left()}`,
    `L${left(thickness)}`,
    `Q${at(corner / 2, depth, thickness)} ${at(corner, depth, thickness)}`,
    `L${at(width - corner, depth, thickness)}`,
    `Q${at(width, depth, thickness)} ${at(width, depth - corner, thickness)}`,
    `L${at(width, corner, thickness)}`,
    `Q${at(width, corner / 2, thickness)} ${right(thickness)}`,
    `L${right()}`,
    `Q${at(width, corner / 2)} ${at(width, corner)}`,
    `L${at(width, depth - corner)}`,
    `Q${at(width, depth)} ${at(width - corner, depth)}`,
    `L${at(corner, depth)}`,
    `Q${at(corner / 2, depth)} ${left()}Z`,
  ].join('');
}

function matrix(x: number, y: number, scale: number, place: string): string {
  return `matrix(${short(slope * scale)} ${short(x * scale)} ${short(y * scale)} ${short(scale / 2)} ${place})`;
}

export function lyingAt(x: number, y: number, level: number, scale = 1): string {
  return matrix(0.5, -slope, scale, seen(x, y, level));
}

export function climbingAt(x: number, y: number, level: number, scale = 1): string {
  return matrix(-0.5, slope, scale, seen(x, y, level));
}
