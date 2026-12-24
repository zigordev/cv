import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ProductLogo } from './product-logo.tsx';

function pathIn(drawing: string): string | undefined {
  return drawing.match(/<path [^>]*\bd="([^"]+)"/)?.[1];
}

describe('a product’s logo', () => {
  it('draws the CV’s from the same shape as its tab icon', () => {
    const mark = readFileSync(new URL('../../../../../logo/mark.svg', import.meta.url), 'utf8');
    expect(pathIn(mark)).toBeDefined();
    expect(pathIn(renderToStaticMarkup(<ProductLogo name="cv" />))).toBe(pathIn(mark));
  });

  it('carries no colour of its own, and says nothing to a screen reader', () => {
    const drawings = (['cv', 'gpool', 'trading-bot'] as const).map((name) =>
      renderToStaticMarkup(<ProductLogo name={name} />)
    );
    expect(new Set(drawings.map(pathIn)).size).toBe(drawings.length);
    for (const drawing of drawings) {
      expect(drawing).not.toMatch(/ (?:fill|color|stroke|style)="/);
      expect(drawing).toMatch(/^<span [^>]*aria-hidden="true"><svg [^>]*aria-hidden="true">/);
    }
  });
});
