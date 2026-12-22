import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { describe, expect, it } from 'vitest';
import { locales } from '../i18n/locales.ts';
import { cvIn } from './document.ts';
import { fontFacesOf, printStyles, printWeights } from './styles.ts';

const fonts = dirname(createRequire(import.meta.url).resolve('@fontsource/mona-sans/400.css'));

function facesIn(css: string): string[] {
  return css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
}

function rangesOf(faces: readonly string[]): [number, number][] {
  return faces.flatMap((face) =>
    (face.match(/unicode-range:\s*([^;]+);/)?.[1] ?? '').split(',').map((range) => {
      const [from = '', to = from] = range.trim().replace('U+', '').split('-');
      return [Number.parseInt(from, 16), Number.parseInt(to, 16)] as [number, number];
    })
  );
}

function textsOf(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(textsOf) : [];
}

describe('the print styles', () => {
  it('embed the fixed Mona Sans, Latin and Latin Extended in four weights, as data', () => {
    const faces = facesIn(printStyles());
    expect(faces).toHaveLength(printWeights.length * 2);
    expect(faces.map((face) => Number(face.match(/font-weight: (\d+);/)?.[1]))).toEqual(
      printWeights.flatMap((weight) => [weight, weight])
    );
    for (const face of faces) {
      expect(face).toContain("font-family: 'Mona Sans';");
      expect(face).toMatch(
        /src: url\(data:font\/woff2;base64,[A-Za-z0-9+/]+=*\) format\('woff2'\);/
      );
    }
  });

  it('carry the tokens with the colours of the CV, and the sheet of the page', () => {
    const styles = printStyles();
    expect(styles).toContain(':root[data-product="cv"]');
    expect(styles).toContain('@page {');
    expect(styles).toContain('font-variant-ligatures: none;');
  });

  it('cover every letter of the CV in every language, so no other font fills in', () => {
    const ranges = rangesOf(facesIn(printStyles()));
    for (const locale of locales) {
      const letters = new Set(textsOf(cvIn(locale)).flatMap((text) => [...text]));
      const missing = [...letters].filter((letter) => {
        const code = letter.codePointAt(0) ?? 0;
        return !ranges.some(([from, to]) => code >= from && code <= to);
      });
      expect(missing, locale).toEqual([]);
    }
  });

  it('keep only the faces it prints, and nothing from a sheet without faces', () => {
    const css = [
      "@font-face { font-weight: 400; src: url(./files/mona-sans-vietnamese-400-normal.woff2) format('woff2'); }",
      "@font-face { font-weight: 400; src: url(./files/mona-sans-latin-400-normal.woff2) format('woff2'), url(./files/mona-sans-latin-400-normal.woff) format('woff'); unicode-range: U+0000-00FF; }",
    ].join('\n');
    const faces = fontFacesOf(css, fonts);
    expect(faces).toHaveLength(1);
    expect(faces[0]).toContain('unicode-range: U+0000-00FF;');
    expect(faces[0]).not.toContain('./files/');
    expect(fontFacesOf('body { color: black; }', fonts)).toEqual([]);
  });
});
