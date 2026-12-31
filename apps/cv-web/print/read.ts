import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFOperatorList, TextItem } from 'pdfjs-dist/types/src/display/api.js';
import { type ReadPdf, squeeze } from '../src/print/rules.ts';

interface Piece {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly end: number;
  readonly size: number;
}

interface Bookmark {
  readonly title: string;
  readonly items: readonly Bookmark[];
}

function titlesOf(bookmarks: readonly Bookmark[]): string[] {
  return bookmarks.flatMap((bookmark) => [bookmark.title, ...titlesOf(bookmark.items)]);
}

function pieceOf(item: TextItem): Piece {
  const [, , , size = 0, x = 0, y = 0] = item.transform as number[];
  return { text: item.str, x, y, end: x + item.width, size: Math.abs(size) };
}

export function linesOf(pieces: readonly Piece[]): string[] {
  const rows: Piece[][] = [];
  const sorted = [...pieces].sort((a, b) => b.y - a.y || a.x - b.x);
  for (const piece of sorted) {
    const row = rows.at(-1);
    const first = row?.[0];
    if (row !== undefined && first !== undefined && Math.abs(first.y - piece.y) < 2) {
      row.push(piece);
    } else {
      rows.push([piece]);
    }
  }
  return rows
    .map((row) =>
      row
        .sort((a, b) => a.x - b.x)
        .reduce((line, piece, index) => {
          const before = row[index - 1];
          const gap = before === undefined ? 0 : piece.x - before.end;
          return gap > piece.size * 0.15 ? `${line} ${piece.text}` : `${line}${piece.text}`;
        }, '')
    )
    .map(squeeze)
    .filter((line) => line !== '');
}

export function markedIn(marks: unknown): boolean {
  const flags = marks instanceof Map ? Object.fromEntries(marks) : marks;
  return (flags as { Marked?: unknown } | null)?.Marked === true;
}

export function fontsIn(bytes: Uint8Array): { fonts: number; type3Fonts: number } {
  const raw = Buffer.from(bytes).toString('latin1');
  return {
    fonts: raw.match(/\/Type\s*\/Font\b/g)?.length ?? 0,
    type3Fonts: raw.match(/\/Subtype\s*\/Type3\b/g)?.length ?? 0,
  };
}

export function textColorsIn({ fnArray, argsArray }: PDFOperatorList): string[] {
  const colors = new Set<string>();
  const saved: string[] = [];
  let fill = '#000000';
  fnArray.forEach((operator, index) => {
    if (operator === OPS.save) {
      saved.push(fill);
    } else if (operator === OPS.restore) {
      fill = saved.pop() ?? fill;
    } else if (operator === OPS.setFillRGBColor) {
      fill = String(argsArray[index]?.[0]);
    } else if (operator === OPS.showText) {
      colors.add(fill);
    }
  });
  return [...colors];
}

export async function readPdf(bytes: Uint8Array): Promise<ReadPdf> {
  const loading = getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
  try {
    const document = await loading.promise;
    const meta = await document.getMetadata();
    const info = meta.info as { Title?: string; Language?: string };
    const marks = await document.getMarkInfo();
    const outline = (await document.getOutline()) ?? [];
    const pages: string[][] = [];
    const colors = new Set<string>();
    let structured = true;
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const content = await page.getTextContent({ disableNormalization: true });
      const items = content.items.filter((item): item is TextItem => 'str' in item);
      pages.push(linesOf(items.map(pieceOf)));
      structured &&= (await page.getStructTree()) !== null;
      for (const color of textColorsIn(await page.getOperatorList())) {
        colors.add(color);
      }
    }
    return {
      title: info.Title ?? '',
      language: info.Language ?? '',
      tagged: markedIn(marks) && structured,
      ...fontsIn(bytes),
      colors: [...colors],
      outline: titlesOf(outline),
      pages,
    };
  } finally {
    await loading.destroy();
  }
}
