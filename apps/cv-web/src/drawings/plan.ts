import { type Slab, seen } from './isometry.ts';
import { type Box, endOf, type Point, type Way } from './ways.ts';

export const thickness = 15;

const corner = 11;
const gap = 3;
const headLength = 8;
const headWidth = 5;

function towards(from: Point, to: Point, distance: number): Point {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [
    from[0] + ((to[0] - from[0]) / length) * distance,
    from[1] + ((to[1] - from[1]) / length) * distance,
  ];
}

export function slabOf(box: Box, across: number, round: number, level: number): Slab {
  return {
    x: box.y,
    y: across - box.x - box.width,
    width: box.height,
    depth: box.width,
    corner: round,
    level,
  };
}

function spotOf([x, y]: Point, across: number): string {
  return seen(y, across - x);
}

function behindTheTile(way: Way): number {
  const [before, end] = endOf(way);
  return end[1] > before[1] || end[0] < before[0] ? thickness : 0;
}

export function lineOf(way: Way, across: number): string {
  const [before, end] = endOf(way);
  const points = [...way.slice(0, -1), towards(end, before, gap + 2 + behindTheTile(way))];
  return points
    .map((point, index) => {
      const previous = points[index - 1];
      const next = points[index + 1];
      if (previous === undefined) {
        return `M${spotOf(point, across)}`;
      }
      if (next === undefined) {
        return `L${spotOf(point, across)}`;
      }
      const into = spotOf(towards(point, previous, corner), across);
      const outOf = spotOf(towards(point, next, corner), across);
      return `L${into}Q${spotOf(point, across)} ${outOf}`;
    })
    .join('');
}

export function headOf(way: Way, across: number): string {
  const [before, end] = endOf(way);
  const tip = towards(end, before, gap + behindTheTile(way));
  const back = towards(tip, before, headLength);
  const x = ((tip[0] - back[0]) / headLength) * headWidth;
  const y = ((tip[1] - back[1]) / headLength) * headWidth;
  return [
    `M${spotOf([back[0] - y, back[1] + x], across)}`,
    `L${spotOf(tip, across)}`,
    `L${spotOf([back[0] + y, back[1] - x], across)}`,
  ].join('');
}
