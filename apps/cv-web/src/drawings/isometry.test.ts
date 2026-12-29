import { describe, expect, it } from 'vitest';
import {
  climbingAt,
  lyingAt,
  type Slab,
  seen,
  short,
  sideOf,
  spotAt,
  topOf,
  widthOf,
} from './isometry.ts';

const slab: Slab = { x: 0, y: 0, width: 100, depth: 60, corner: 10, level: 20 };

describe('the isometric view', () => {
  it('shows a point to the right and in front of another lower on the page, and a level higher', () => {
    expect(spotAt(0, 0)).toEqual([0, 0]);
    expect(seen(100, 0)).toBe('86.6 50');
    expect(seen(0, 100)).toBe('-86.6 50');
    expect(seen(100, 100)).toBe('0 100');
    expect(seen(100, 100, 30)).toBe('0 70');
  });

  it('is as wide as both sides of a slab seen from their corner', () => {
    expect(short(widthOf(300, 300))).toBe(519.62);
  });

  it('draws the top of a slab as a closed shape with four round corners', () => {
    const top = topOf(slab);

    expect(top.startsWith(`M${seen(10, 0, 20)}`)).toBe(true);
    expect(top.match(/Q/g)).toHaveLength(4);
    expect(top).toContain(`Q${seen(100, 60, 20)} ${seen(90, 60, 20)}`);
    expect(top.endsWith('Z')).toBe(true);
  });

  it('draws the side of a slab from its edge down to its thickness', () => {
    const side = sideOf(slab, 8);

    expect(side).toContain(`Q${seen(100, 60, 12)} ${seen(100, 50, 12)}`);
    expect(side).toContain(`Q${seen(100, 60, 20)} ${seen(90, 60, 20)}`);
    expect(side.endsWith('Z')).toBe(true);
  });

  it('lays words down on a slab, or lets them climb it, at the size they are given', () => {
    expect(lyingAt(0, 0, 0)).toBe('matrix(0.87 0.5 -0.87 0.5 0 0)');
    expect(climbingAt(0, 0, 0, 2)).toBe('matrix(1.73 -1 1.73 1 0 0)');
  });
});
