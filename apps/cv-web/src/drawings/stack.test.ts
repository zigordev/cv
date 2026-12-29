import { describe, expect, it } from 'vitest';
import {
  frameOf,
  type Layer,
  type Logo,
  levelOf,
  plateAt,
  postsOn,
  rise,
  stackOf,
  thicknessAt,
  tileAt,
} from './stack.ts';

const logo: Logo = { path: 'M0 0', fillRule: 'nonzero' };

const layers: readonly Layer[] = [
  { id: 'base', name: 'Base', note: 'Shared base', href: '/projects/base' },
  { id: 'app', name: 'App', note: 'Product', href: '/projects/app', logo },
  { id: 'service', name: 'Service', note: 'Shared service', href: '/projects/service' },
];

describe('the stack of layers', () => {
  it('lays what carries a logo as tiles on top of the plates, each group in its order', () => {
    const stack = stackOf(layers);

    expect(stack.plates.map(({ id }) => id)).toEqual(['base', 'service']);
    expect(stack.tiles.map(({ id }) => id)).toEqual(['app']);
    expect(levelOf(stack, 'base')).toBe(0);
    expect(levelOf(stack, 'service')).toBe(1);
    expect(levelOf(stack, 'app')).toBe(2);
  });

  it('has room for four tiles, and says so when there are more', () => {
    const tiles = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ ...layers[1], id: `app-${index}` }) as Layer);

    expect(stackOf(tiles(4)).tiles).toHaveLength(4);
    expect(() => stackOf(tiles(5))).toThrow('The stack carries up to 4 tiles');
  });

  it('puts the tiles beside each other, clear of one another', () => {
    const spots = [0, 1, 2, 3].map((index) => tileAt(index, 2));

    expect(new Set(spots.map(({ x, y }) => `${x} ${y}`)).size).toBe(4);
    for (const { x, y, width, depth } of spots) {
      expect([0, 156]).toContain(x);
      expect([0, 156]).toContain(y);
      expect(x + width).toBeLessThanOrEqual(plateAt(0).width);
      expect(y + depth).toBeLessThanOrEqual(plateAt(0).depth);
    }
  });

  it('keeps room above the plates for the ones that rise', () => {
    const three = stackOf([...layers, { id: 'third', name: 'Third', note: 'Shared' }]);
    const two = frameOf(stackOf(layers));

    expect(frameOf(three).y).toBeLessThan(two.y);
    expect(two.y).toBeLessThan(-(plateAt(2).level + rise));
    expect(frameOf(three).height - two.height).toBe(two.y - frameOf(three).y);
  });

  it('gives the lowest plate the thickest side, and ties each plate to the next with three posts', () => {
    expect(thicknessAt(0)).toBeGreaterThan(thicknessAt(1));
    expect(postsOn(plateAt(0))).toHaveLength(3);
    expect(postsOn(plateAt(0), rise)).not.toEqual(postsOn(plateAt(0)));
  });
});
