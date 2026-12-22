import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);

export const printWeights = [400, 500, 600, 700] as const;

const printSubsets = /mona-sans-(?:latin|latin-ext)-\d+-normal\.woff2/;

function dataUrlOf(file: string): string {
  return `url(data:font/woff2;base64,${readFileSync(file).toString('base64')}) format('woff2')`;
}

export function fontFacesOf(css: string, folder: string): string[] {
  return (css.match(/@font-face\s*\{[^}]*\}/g) ?? []).flatMap((face) => {
    const file = face.match(printSubsets)?.[0];
    if (file === undefined) {
      return [];
    }
    return [face.replace(/src:[^;]*;/, `src: ${dataUrlOf(join(folder, 'files', file))};`)];
  });
}

export function printStyles(): string {
  const fonts = dirname(require.resolve('@fontsource/mona-sans/400.css'));
  const faces = printWeights.flatMap((weight) =>
    fontFacesOf(readFileSync(join(fonts, `${weight}.css`), 'utf8'), fonts)
  );
  const tokens = readFileSync(require.resolve('@zigordev/tokens/tokens.css'), 'utf8');
  const sheet = readFileSync(new URL('./print.css', import.meta.url), 'utf8');
  return [...faces, tokens, sheet].join('\n');
}
