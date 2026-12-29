import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { cobalt } from './cobalt.ts';

const tokens = readFileSync(createRequire(import.meta.url).resolve('@zigordev/ui/ui.css'), 'utf8');

const look = readFileSync(new URL('look.css', import.meta.url), 'utf8');

function colorOf(css: string, name: string): string | undefined {
  return css.match(new RegExp(`--ds-${name}:\\s*([^;}]+)`))?.[1];
}

describe('the cobalt of the link pictures', () => {
  it('is the one that the pages show in the light scheme', () => {
    for (const [name, color] of Object.entries(cobalt)) {
      const scale =
        name === 'color-bg-page'
          ? 'color-scale-neutral-2'
          : colorOf(tokens, name)?.match(/^var\(--ds-(.+)\)$/)?.[1];
      const shade = scale?.match(/^color-scale-(accent|neutral)-(\w+)$/);

      expect(colorOf(look, `color-palette-${shade?.[1]}-light-${shade?.[2]}`), name).toBe(color);
    }
  });
});
