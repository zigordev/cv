import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { locales } from '../src/i18n/locales.ts';
import { cvIn, printDocument } from '../src/print/document.ts';
import { pdfFileOf } from '../src/print/file.ts';
import { brokenRules } from '../src/print/rules.ts';
import { printStyles } from '../src/print/styles.ts';
import { readPdf } from './read.ts';

const folder = fileURLToPath(new URL('..', import.meta.url));
const executablePath = process.env.CHROMIUM_PATH;
const styles = printStyles();
const browser = await chromium.launch(executablePath === undefined ? {} : { executablePath });

try {
  const page = await browser.newPage();
  for (const locale of locales) {
    const cv = cvIn(locale);
    await page.setContent(printDocument({ cv, locale, styles }), { waitUntil: 'load' });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const pdf = await page.pdf({
      format: 'A4',
      preferCSSPageSize: true,
      tagged: true,
      outline: true,
    });
    const file = pdfFileOf(folder, locale);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, pdf);
    const read = await readPdf(pdf);
    const broken = brokenRules(read, cv, locale);
    for (const rule of broken) {
      process.stderr.write(`${locale}: ${rule}\n`);
    }
    if (broken.length > 0) {
      process.exitCode = 1;
    }
    const size = Math.round(pdf.byteLength / 1024);
    process.stdout.write(
      `${locale}: ${file}, ${read.pages.length} pages, ${size} KB, ${broken.length} rules broken\n`
    );
  }
} finally {
  await browser.close();
}
