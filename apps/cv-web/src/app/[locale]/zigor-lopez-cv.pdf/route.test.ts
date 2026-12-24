import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Locale, locales } from '../../../i18n/locales.ts';
import { pdfFileOf, pdfPathOf } from '../../../print/file.ts';

const logged = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock('../../../lib/logger.ts', () => ({ getLogger: () => logged }));

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cv-pdf-'));
  vi.spyOn(process, 'cwd').mockReturnValue(folder);
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
  vi.restoreAllMocks();
  logged.warn.mockReset();
});

async function pdfIn(locale: string): Promise<Response> {
  const { GET } = await import('./route.ts');
  return GET(new Request(`http://cv.localhost/${locale}/zigor-lopez-cv.pdf`), {
    params: Promise.resolve({ locale }),
  });
}

async function printed(locale: Locale, bytes: number[]): Promise<void> {
  await mkdir(join(folder, 'pdf'), { recursive: true });
  await writeFile(pdfFileOf(folder, locale), Buffer.from(bytes));
}

describe('the PDF', () => {
  it('lives at one address per language, English without a prefix', () => {
    expect(locales.map(pdfPathOf)).toEqual([
      '/zigor-lopez-cv.pdf',
      '/es/zigor-lopez-cv.pdf',
      '/eu/zigor-lopez-cv.pdf',
    ]);
    expect(pdfFileOf('/app', 'es')).toBe('/app/pdf/zigor-lopez-cv.es.pdf');
  });

  it.each(locales)(
    'is the file the build printed in %s, shown in the browser and kept by nobody',
    async (locale) => {
      await printed(locale, [37, 80, 68, 70, locales.indexOf(locale)]);
      const response = await pdfIn(locale);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('application/pdf');
      expect(response.headers.get('content-disposition')).toBe(
        'inline; filename="zigor-lopez-cv.pdf"'
      );
      expect(response.headers.get('cache-control')).toBe(
        'private, no-cache, no-store, max-age=0, must-revalidate'
      );
      expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([
        37,
        80,
        68,
        70,
        locales.indexOf(locale),
      ]);
      expect(logged.warn).not.toHaveBeenCalled();
    }
  );

  it('is not found in a language the CV does not have', async () => {
    const response = await pdfIn('fr');
    expect(response.status).toBe(404);
    expect(logged.warn).not.toHaveBeenCalled();
  });

  it('is not found, with a warning, where the build printed no file', async () => {
    const response = await pdfIn('es');
    expect(response.status).toBe(404);
    expect(logged.warn).toHaveBeenCalledWith({
      event: 'pdf.unreadable',
      locale: 'es',
      code: 'ENOENT',
    });
  });
});
