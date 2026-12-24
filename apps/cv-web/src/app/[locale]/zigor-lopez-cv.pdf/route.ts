import { readFile } from 'node:fs/promises';
import { isLocale } from '../../../i18n/locales.ts';
import { getLogger } from '../../../lib/logger.ts';
import { pdfFileOf, pdfName } from '../../../print/file.ts';

export const dynamic = 'force-dynamic';

export interface PdfRoute {
  readonly params: Promise<{ locale: string }>;
}

export async function GET(_request: Request, { params }: PdfRoute): Promise<Response> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    return new Response(null, { status: 404 });
  }
  try {
    const pdf = await readFile(pdfFileOf(process.cwd(), locale));
    return new Response(new Uint8Array(pdf), {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="${pdfName}"`,
        'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate',
      },
    });
  } catch (error) {
    getLogger().warn({
      event: 'pdf.unreadable',
      locale,
      code: (error as NodeJS.ErrnoException).code ?? 'unknown',
    });
    return new Response(null, { status: 404 });
  }
}
