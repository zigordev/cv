import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../../test/locale.ts';
import { asHtml, textsIn } from '../../../../test/texts.ts';
import { homeOf, locales, pathIn } from '../../../i18n/locales.ts';
import { messagesOf } from '../../../i18n/messages.ts';
import ContactPage, { generateMetadata } from './page.tsx';

async function contactPageIn(locale: (typeof locales)[number]): Promise<string> {
  testLocale.current = locale;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
      {await ContactPage()}
    </NextIntlClientProvider>
  );
}

describe('the contact page', () => {
  it('names itself, then holds the form and its notice, and leaves the profiles to the top bar', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      const html = await contactPageIn(locale);

      expect(html).toContain(`<h1>${asHtml(t('cv.contact.title'))}</h1></header>`);
      expect(html).toMatch(/<form [^>]*novalidate=""/i);
      expect(html).toContain(asHtml(t('contact.send')));
      expect(html).toContain(asHtml(t('contact.notice')));
      expect(html).toContain(asHtml(t('contact.object')));
      expect(html).toContain(
        `href="${locale === 'en' ? '' : `/${locale}`}/privacy">${asHtml(t('contact.privacy'))}</a>`
      );
      expect(html).not.toContain('<h2');
      expect(html).not.toContain('https://');
      expect(await generateMetadata()).toMatchObject({
        title: t('contact.metaTitle'),
        description: t('contact.metaDescription'),
        alternates: { canonical: pathIn(locale, '/contact') },
        openGraph: { type: 'website', url: pathIn(locale, '/contact') },
      });
    }
  });

  it('leads back to the CV above its title, in every language', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      const html = await contactPageIn(locale);

      expect(html).toContain(`<nav aria-label="${asHtml(t('app.breadcrumbs'))}"`);
      expect(html).toMatch(
        new RegExp(
          `<a class="ds-breadcrumbs__link" href="${homeOf(locale)}">.*${asHtml(t('app.home'))}</span></a>`
        )
      );
      expect(html).toContain(`aria-current="page">${asHtml(t('cv.contact.title'))}</span>`);
      expect(html.indexOf('</nav>')).toBeLessThan(html.indexOf('<h1>'));
    }
  });

  it('asks for the name, the address and the message, and hides the trap from people', async () => {
    const t = textsIn('en');
    const html = await contactPageIn('en');

    expect(html).toMatch(/<input [^>]*autocomplete="name"/i);
    expect(html).toMatch(/<input [^>]*type="email"/);
    expect(html).toContain(asHtml(t('contact.emailHint')));
    expect(html).toMatch(/<textarea [^>]*rows="7"/);
    expect(html).toMatch(
      new RegExp(
        `<div class="[^"]+" aria-hidden="true"><label>${asHtml(t('contact.website'))}<input type="text" tabindex="-1" autoComplete="off" name="website"`,
        'i'
      )
    );
  });
});
