import { join } from 'node:path';
import { homeOf, type Locale } from '../i18n/locales.ts';

export const pdfAddress = '/zigor-lopez-cv.pdf';

export const pdfName = 'zigor-lopez-cv.pdf';

export function pdfPathOf(locale: Locale): string {
  const home = homeOf(locale);
  return home === '/' ? pdfAddress : `${home}${pdfAddress}`;
}

export function pdfFileOf(folder: string, locale: Locale): string {
  return join(folder, 'pdf', `zigor-lopez-cv.${locale}.pdf`);
}
