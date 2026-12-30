import { describe, expect, it } from 'vitest';
import {
  boxOf,
  endOf,
  gridOf,
  islandsOf,
  nameBoxOf,
  type Place,
  passes,
  planOf,
  type Way,
  waysOf,
} from './ways.ts';

const rows = ['. a b c . .', '. d . e . .'];

const grid = gridOf(rows);

function corners(way: Way | undefined): number | undefined {
  return way === undefined ? undefined : way.length - 2;
}

describe('the plan of an opened layer', () => {
  it('gives each piece the box of its cell, and refuses a row without six cells', () => {
    const [a, b, d] = ['a', 'b', 'd'].map((id) => boxOf(grid, id));

    expect(grid.boxes.size).toBe(5);
    expect(a?.y).toBe(b?.y);
    expect(a?.x).toBe(d?.x);
    expect((b?.x ?? 0) - (a?.x ?? 0)).toBeGreaterThan(a?.width ?? 0);
    expect(() => gridOf(['a b c'])).toThrow('A row of the opened layer has 6 cells');
    expect(() => boxOf(grid, 'nowhere')).toThrow('"nowhere" stands nowhere on the opened layer');
  });

  it('leads straight to a neighbour, and turns once to a piece in another row and column', () => {
    const [none, straight, turned] = waysOf(
      grid,
      [],
      [{ piece: 'a' }, { piece: 'b' }, { piece: 'e' }]
    );

    expect(none).toEqual([]);
    expect(corners(straight?.[0])).toBe(0);
    expect(corners(turned?.[0])).toBe(1);
  });

  it('goes round a piece that stands between two others', () => {
    const [, ways] = waysOf(grid, [], [{ piece: 'a' }, { piece: 'c' }]);

    expect(corners(ways?.[0])).toBe(2);
  });

  it('comes from every piece that a step names, and keeps their arrows apart', () => {
    const [, , , joined] = waysOf(
      grid,
      [],
      [{ piece: 'a' }, { piece: 'c' }, { piece: 'd' }, { piece: 'b', after: ['a', 'c'] }]
    );
    const ends = joined?.map((way) => endOf(way)[1].join(' '));

    expect(joined).toHaveLength(2);
    expect(new Set(ends).size).toBe(2);
  });

  it('fails when a piece is walled in, so that no arrow is drawn over another', () => {
    const walled = gridOf(['a b . . . .']);
    const wall = new Map([
      ...walled.boxes,
      ['w', { x: -50, y: -50, width: 260, height: 300 }],
    ]) as typeof walled.boxes;

    expect(() => waysOf({ ...walled, boxes: wall }, [], [{ piece: 'a' }, { piece: 'b' }])).toThrow(
      'No free way leads from "a" to "b" on the opened layer'
    );
  });

  it('frames the pieces of a place, and moves its name away from an arrow that crosses it', () => {
    const wide = gridOf(['a b c . . .', 'd . . . . .']);
    const top: Place = { name: 'Top', pieces: ['a', 'b', 'c'] };
    const [, ways = []] = waysOf(wide, [], [{ piece: 'a' }, { piece: 'd' }]);
    const [free] = islandsOf(wide, [top], []);
    const [crossed] = islandsOf(
      wide,
      [top],
      [
        [
          [free?.signAt ?? 0, 0],
          [free?.signAt ?? 0, 400],
        ],
        ...ways,
      ]
    );

    for (const id of top.pieces) {
      const box = boxOf(wide, id);
      expect(free?.box.x).toBeLessThan(box.x);
      expect((free?.box.y ?? 0) + (free?.box.height ?? 0)).toBeGreaterThan(box.y + box.height);
    }
    expect(crossed?.signAt).toBeGreaterThan(free?.signAt ?? 0);
  });

  it('lets an arrow in beside the name of a place, where the name ends before the piece does', () => {
    const flow = { id: 'up', steps: [{ piece: 'd' }, { piece: 'a' }] };
    const named = (name: string) => {
      const plan = planOf(rows, [{ name, pieces: ['a'] }], [flow]);
      const [, [way] = []] = plan.routes.get('up') ?? [];
      const [island] = plan.islands;
      if (way === undefined || island === undefined) {
        throw new Error('The flow has no arrow, or the place no ground');
      }
      const { x, width } = boxOf(plan.grid, 'a');
      return { crossed: passes(way, nameBoxOf(island)), at: (endOf(way)[1][0] - x) / width };
    };

    expect(named('Short')).toEqual({ crossed: false, at: 0.5 });
    expect(named('Longer name').crossed).toBe(false);
    expect(named('Longer name').at).toBeGreaterThan(0.6);
    expect(named('Longer name').at).toBeLessThan(0.9);
    expect(named('A name with no room beside it')).toEqual({ crossed: true, at: 0.5 });
  });

  it('writes the name of a wide place between two pieces when an arrow leaves each of them', () => {
    const wide = ['a b c . . .', 'd e f . . .'];
    const place: Place = { name: 'A long name here', pieces: ['a', 'b', 'c'] };
    const flows = ['a d', 'b e', 'c f'].map((pair) => ({
      id: pair,
      steps: pair.split(' ').map((piece) => ({ piece })),
    }));
    const { islands, routes } = planOf(wide, [place], flows);
    const [island] = islands;
    const crossed = [...routes.values()]
      .flat(2)
      .filter((way) => island === undefined || passes(way, nameBoxOf(island)));

    expect(crossed).toEqual([]);
  });

  it('avoids the ground of a place that a flow has nothing to do with', () => {
    const wide = gridOf(['a . b . . .', '. x . . . .', 'c . d . . .']);
    const between: Place = { name: 'Between', pieces: ['x'] };
    const [, ways] = waysOf(wide, [between], [{ piece: 'a' }, { piece: 'd' }]);
    const [island] = islandsOf(wide, [between], []);
    const { x = 0, y = 0, width = 0, height = 0 } = island?.box ?? {};
    const inside = ways?.[0]?.some(
      ([right, down]) => right > x && right < x + width && down > y && down < y + height
    );

    expect(inside).toBe(false);
  });
});
