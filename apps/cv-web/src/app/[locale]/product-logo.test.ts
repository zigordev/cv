import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { logoOf } from './product-logo.ts';

describe('a product’s logo', () => {
  it('has the same shape as the CV’s tab icon', () => {
    const mark = readFileSync(new URL('../../../../../logo/mark.svg', import.meta.url), 'utf8');
    const shape = mark.match(/<path [^>]*\bd="([^"]+)"/)?.[1];
    expect(shape).toBeDefined();
    expect(logoOf('cv').path).toBe(shape);
  });

  it('is a shape of its own for each product', () => {
    const shapes = (['cv', 'gpool', 'trading-bot'] as const).map((name) => logoOf(name).path);
    expect(new Set(shapes).size).toBe(shapes.length);
  });
});
