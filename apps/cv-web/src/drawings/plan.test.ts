import { describe, expect, it } from 'vitest';
import { seen } from './isometry.ts';
import { headOf, lineOf, slabOf } from './plan.ts';

const across = 400;

describe('what an opened layer draws', () => {
  it('turns the plan so that its left stands at the back', () => {
    expect(slabOf({ x: 10, y: 20, width: 100, height: 60 }, across, 11, 15)).toEqual({
      x: 20,
      y: 290,
      width: 60,
      depth: 100,
      corner: 11,
      level: 15,
    });
  });

  it('starts a way at its piece, rounds its corners and stops short of the next piece', () => {
    const line = lineOf(
      [
        [0, 0],
        [100, 0],
        [100, 100],
      ],
      across
    );

    expect(line.startsWith(`M${seen(0, across)}`)).toBe(true);
    expect(line).toContain(`Q${seen(0, across - 100)}`);
    expect(line).not.toContain(seen(100, across - 100));
  });

  it('ends a way with a head of three points, further from a piece whose side hides it', () => {
    const forward = headOf(
      [
        [0, 0],
        [100, 0],
      ],
      across
    );
    const back = headOf(
      [
        [100, 0],
        [0, 0],
      ],
      across
    );

    expect(forward.match(/[ML]/g)).toEqual(['M', 'L', 'L']);
    expect(forward).toContain(`L${seen(0, across - 97)}L`);
    expect(back).toContain(`L${seen(0, across - 18)}L`);
  });
});
