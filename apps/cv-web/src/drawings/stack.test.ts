import { describe, expect, it } from 'vitest';
import {
  frameOf,
  type Layer,
  type Logo,
  levelOf,
  middleOf,
  onTile,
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

function products(count: number): readonly Layer[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `app-${index}`,
    name: `App ${index}`,
    note: 'Product',
    logo,
  }));
}

describe('the stack of layers', () => {
  it('lays what carries a logo as tiles on top of the plates, each group in its order', () => {
    const stack = stackOf(layers);

    expect(stack.plates.map(({ id }) => id)).toEqual(['base', 'service']);
    expect(stack.tiles.map(({ id }) => id)).toEqual(['app']);
    expect(levelOf(stack, 'base')).toBe(0);
    expect(levelOf(stack, 'service')).toBe(1);
    expect(levelOf(stack, 'app')).toBe(2);
  });

  it('makes its tiles smaller as they get more, up to sixteen, and says so when there are too many', () => {
    const floorFor = (count: number) => stackOf(products(count)).floor;

    expect([1, 3, 4, 5, 9, 10, 16].map((count) => floorFor(count).across)).toEqual([
      2, 2, 2, 3, 3, 4, 4,
    ]);
    expect(floorFor(5).name?.size).toBeLessThan(floorFor(4).name?.size ?? 0);
    expect(floorFor(10).name).toBeUndefined();
    expect(() => stackOf(products(17))).toThrow('The stack carries up to 16 tiles');
  });

  it.each([4, 9, 16])('puts %i tiles beside each other on the plate below', (count) => {
    const { floor, tiles } = stackOf(products(count));
    const slabs = tiles.map((_, index) => tileAt(floor, index, 2));

    expect(new Set(slabs.map(({ x, y }) => `${x} ${y}`)).size).toBe(count);
    for (const { x, y, width, depth } of slabs) {
      expect(x % (width + 12)).toBe(0);
      expect(y % (depth + 12)).toBe(0);
      expect(x + width).toBeLessThanOrEqual(plateAt(0).width);
      expect(y + depth).toBeLessThanOrEqual(plateAt(0).depth);
    }
  });

  it('fills the floor from the front, and both sides alike', () => {
    const { floor } = stackOf(products(6));
    const spots = Array.from({ length: 6 }, (_, index) => {
      const { x, y } = tileAt(floor, index, 0);
      return [x, y];
    });

    expect(spots).toEqual([
      [208, 208],
      [104, 208],
      [208, 104],
      [0, 208],
      [208, 0],
      [104, 104],
    ]);
  });

  it('keeps the logo and the name of a tile on its face', () => {
    for (const count of [4, 9, 16]) {
      const { floor } = stackOf(products(count));
      const slab = tileAt(floor, 0, 1);
      const drawn = 40 * floor.logo.scale;
      const [x, y, level] = onTile(slab, floor.logo);

      expect(level).toBe(slab.level);
      expect(x).toBeGreaterThan(slab.x);
      expect(x + drawn).toBeLessThan(slab.x + slab.width);
      expect(y + drawn).toBeLessThan(slab.y + (floor.name?.y ?? slab.depth));
    }
  });

  it('knows the middle of a plate and of a tile, wherever they lie', () => {
    const stack = stackOf(layers);
    const [plate, tile] = ['base', 'app'].map((id) => middleOf(stack, id));

    expect(plate).toEqual([0, 150]);
    expect(tile?.[0]).toBeCloseTo(0);
    expect(tile?.[1]).toBe(228 - plateAt(2).level);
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
