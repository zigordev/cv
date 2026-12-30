import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../../test/locale.ts';
import { asHtml, textsIn } from '../../../../test/texts.ts';
import { homeOf, type Locale, locales, pathIn } from '../../../i18n/locales.ts';
import { messagesOf } from '../../../i18n/messages.ts';
import PrivacyPage, { authority, generateMetadata } from './page.tsx';

const titles = [
  'whoTitle',
  'formTitle',
  'visitTitle',
  'processorsTitle',
  'abroadTitle',
  'keepTitle',
  'rightsTitle',
  'noDecisionsTitle',
] as const;

const paragraphs = [
  'formData',
  'formBasis',
  'formRequired',
  'formLimit',
  'askData',
  'askBasis',
  'askAdvice',
  'askLimit',
  'visitCloudflare',
  'visitMeasure',
  'visitBasis',
  'processorsText',
  'abroadText',
  'abroadAnthropic',
  'noDecisionsText',
  'updated',
] as const;

const items = [
  'processorCloudflare',
  'processorAws',
  'processorGoogle',
  'processorGrafana',
  'processorAnthropic',
  'keepDatabase',
  'keepQueue',
  'keepSender',
  'keepBackups',
  'keepInbox',
  'keepAddress',
  'keepQuestion',
  'keepAnthropic',
  'keepAskAddress',
  'keepMeasure',
] as const;

async function privacyPageIn(locale: Locale): Promise<string> {
  testLocale.current = locale;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
      {await PrivacyPage()}
    </NextIntlClientProvider>
  );
}

describe('the privacy page', () => {
  it('says who handles which data, why, with whom, where, for how long, and what a visitor may ask', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      const html = await privacyPageIn(locale);

      expect(html).toContain(`<h1>${asHtml(t('privacy.title'))}</h1>`);
      expect(html).toContain(`>${asHtml(t('privacy.metaDescription'))}</p></header>`);
      for (const title of titles) {
        expect(html).toContain(`<h2>${asHtml(t(`privacy.${title}`))}</h2>`);
      }
      expect(html).toContain(`<h2 id="ask">${asHtml(t('privacy.askTitle'))}</h2>`);
      for (const paragraph of paragraphs) {
        expect(html).toContain(`<p>${asHtml(t(`privacy.${paragraph}`))}</p>`);
      }
      for (const item of items) {
        expect(html).toContain(`<li>${asHtml(t(`privacy.${item}`))}</li>`);
      }
      expect(html).toContain(`<p><strong>${asHtml(t('privacy.rightsObject'))}</strong></p>`);
      const contact = `href="${locale === 'en' ? '' : `/${locale}`}/contact"`;
      expect(html.split(contact).length - 1).toBe(2);
      expect(html).toContain(`<a href="${authority}">aepd.es</a>`);
      expect(await generateMetadata()).toMatchObject({
        title: t('privacy.metaTitle'),
        description: t('privacy.metaDescription'),
        alternates: { canonical: pathIn(locale, '/privacy') },
        openGraph: { type: 'website', url: pathIn(locale, '/privacy') },
      });
    }
  });

  it('leads back to the CV above its title, in every language', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      const html = await privacyPageIn(locale);

      expect(html).toContain(`<nav aria-label="${asHtml(t('app.breadcrumbs'))}"`);
      expect(html).toMatch(
        new RegExp(
          `<a class="ds-breadcrumbs__link" href="${homeOf(locale)}">.*${asHtml(t('app.home'))}</span></a>`
        )
      );
      expect(html).toContain(`aria-current="page">${asHtml(t('privacy.title'))}</span>`);
      expect(html.indexOf('</nav>')).toBeLessThan(html.indexOf('<h1>'));
    }
  });
});
