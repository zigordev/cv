import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { testFlags } from '../../../test/flags.ts';
import { testLocale } from '../../../test/locale.ts';
import { asHtml, textsIn } from '../../../test/texts.ts';
import { homeOf, locales } from '../../i18n/locales.ts';
import { messagesOf } from '../../i18n/messages.ts';
import { pdfPathOf } from '../../print/file.ts';
import { readCv } from './cv.ts';
import Home, { generateMetadata, jsonLdOf, profileOf } from './page.tsx';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({}),
}));

async function home(): Promise<string> {
  const locale = testLocale.current;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
      {await Home()}
    </NextIntlClientProvider>
  );
}

describe('the home page', () => {
  it('opens with the hero, then every section of the CV with an address to jump to', async () => {
    const t = textsIn('en');
    const html = await home();
    expect(html).toContain(`<p class="ds-hero__label">${asHtml(t('cv.hero.label'))}</p>`);
    expect(html).toContain(`<h1 class="ds-hero__title">${asHtml(t('cv.hero.title'))}</h1>`);
    expect(html).toContain(asHtml(t('cv.hero.lede')));
    expect(
      [...html.matchAll(/<section id="([^"]+)" tabindex="-1" class="[^"]+" ([^>]+)>/g)].map(
        (section) => section.slice(1)
      )
    ).toEqual(
      ['experience', 'projects', 'skills', 'education', 'languages', 'contact'].map((id) => [
        id,
        'data-variant="label" data-layout="aside"',
      ])
    );
    for (const entry of [
      'experience-dehn',
      'experience-dominion',
      'projects-design-system',
      'skills-front-end',
      'education-computer-science',
    ]) {
      expect(html).toContain(`id="${entry}" tabindex="-1"`);
    }
    expect(html).toContain(asHtml(t('cv.experience.dehn.point3')));
    expect(html).toContain(asHtml(t('cv.projects.cv.description')));
    expect(html).toContain('Fastify · Kafka · PostgreSQL · pg-boss');
    expect(html).toContain(asHtml(t('cv.languages.basque.level')));
    expect(html).not.toContain('/photo');
  });

  it('names the company beside the role, and the dates and the place of each job', async () => {
    const t = textsIn('en');
    const html = await home();
    const job = html.slice(
      html.indexOf('id="experience-dehn"'),
      html.indexOf('id="experience-wise"')
    );
    expect(job).toContain(
      `<p class="ds-timeline__dates">${asHtml(t('cv.experience.dehn.dates'))}</p>`
    );
    expect(job).toMatch(
      new RegExp(
        `<h3 class="ds-timeline__title">${asHtml(t('cv.experience.dehn.role'))} <span class="[^"]+">· DEHN digital solutions GmbH</span></h3>`
      )
    );
    expect(job).toContain(
      `<p class="ds-timeline__place">${asHtml(t('cv.experience.dehn.place'))}</p>`
    );
    expect(html.split('class="ds-timeline" data-variant="rows"').length - 1).toBe(2);
  });

  it('offers the Ask bar in the hero, and none while cv-ask is off', async () => {
    const t = textsIn('en');
    expect(await home()).not.toContain('ds-search-bar');

    testFlags.askOn = true;

    const html = await home();
    const bar = html.slice(html.indexOf('<div id="ask-bar">'), html.indexOf('ds-hero__actions'));
    expect(bar).toContain(`aria-label="${asHtml(t('search.label'))}"`);
    expect(bar).toContain(`placeholder="${asHtml(t('search.ask.placeholder'))}"`);
    expect(bar).toContain(`${asHtml(t('search.ask.button'))}</button>`);
  });

  it('links the title of every project to its case study, in the language of the page', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const cv = await readCv();
      const html = await home();
      const prefix = locale === 'en' ? '' : `/${locale}`;
      for (const project of cv.projects.items) {
        expect(html).toContain(
          `<a href="${prefix}/projects/${project.id}">${asHtml(project.title)}</a></h3>`
        );
      }
    }
  });

  it('ends with Contact, its text and the profiles', async () => {
    const t = textsIn('en');
    const html = await home();
    const contact = html.slice(html.indexOf('id="contact"'));
    expect(contact).toContain(`>${asHtml(t('cv.contact.title'))}</h2>`);
    expect(contact).toContain(asHtml(t('cv.contact.text')));
    expect(contact).toMatch(/<a [^>]*href="https:\/\/github.com\/zigordev"[^>]*>GitHub/);
    expect(contact).toMatch(
      /GitHub<span class="ds-button__icon" aria-hidden="true"><svg [^>]*class="lucide lucide-arrow-up-right /
    );
    expect(contact).toMatch(
      /<a [^>]*href="https:\/\/www.linkedin.com\/in\/zigor-l%C3%B3pez-san-pelayo-728660239"[^>]*>LinkedIn<span class="ds-button__icon" aria-hidden="true"><svg [^>]*class="lucide lucide-arrow-up-right /
    );
    expect(contact.indexOf('>GitHub<')).toBeLessThan(contact.indexOf('>LinkedIn<'));
    expect(contact).not.toContain('>arrow-up-right<');
    expect(contact).toMatch(/<\/section>$/);
  });

  it('offers the PDF in its language: solid in the hero, quiet in Contact before the profiles', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const label = asHtml(textsIn(locale)('cv.download'));
      const html = await home();
      const link = `<a href="${pdfPathOf(locale)}" download="zigor-lopez-cv.pdf" class="ds-button"`;
      const solid = html.indexOf(
        `<div class="ds-hero__actions">${link} data-variant="solid" data-tone="accent"`
      );
      const quiet = html.indexOf(`${link} data-variant="outline" data-tone="neutral"`);
      expect(solid).toBeGreaterThan(0);
      expect(solid).toBeLessThan(html.indexOf('id="experience"'));
      expect(quiet).toBeGreaterThan(html.indexOf('id="contact"'));
      expect(quiet).toBeLessThan(html.indexOf('href="https://github.com/zigordev"'));
      expect(html.split('lucide-download').length - 1).toBe(2);
      expect(html.split(`${label}</a>`).length - 1).toBe(2);
    }
  });

  it('offers to send a message: quiet in the hero after the PDF, solid in Contact before it', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const label = asHtml(textsIn(locale)('cv.send'));
      const contact = locale === 'en' ? '/contact' : `/${locale}/contact`;
      const html = await home();
      const quiet = html.indexOf(
        `<a class="ds-button" data-variant="outline" data-tone="neutral" data-size="md" href="${contact}">`
      );
      const solid = html.indexOf(
        `<a class="ds-button" data-variant="solid" data-tone="accent" data-size="md" href="${contact}">`
      );
      expect(quiet).toBeGreaterThan(html.indexOf('<div class="ds-hero__actions">'));
      expect(quiet).toBeGreaterThan(html.indexOf(`href="${pdfPathOf(locale)}"`));
      expect(quiet).toBeLessThan(html.indexOf('id="experience"'));
      expect(solid).toBeGreaterThan(html.indexOf('id="contact"'));
      expect(solid).toBeLessThan(html.lastIndexOf(`href="${pdfPathOf(locale)}"`));
      expect(html.split('lucide-mail').length - 1).toBe(2);
      expect(html.split(`${label}</a>`).length - 1).toBe(2);
    }
  });

  it('says it all in Spanish and in Basque', async () => {
    for (const locale of ['es', 'eu'] as const) {
      testLocale.current = locale;
      const t = textsIn(locale);
      const html = await home();
      expect(html).toContain(asHtml(t('cv.hero.title')));
      expect(html).toContain(asHtml(t('cv.experience.wise.point1')));
      expect(html).toContain(asHtml(t('cv.skills.backend.note')));
    }
  });

  it('is shared as a profile, under its title and description, at its own address', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);

      expect(await generateMetadata()).toMatchObject({
        title: t('app.title'),
        description: t('app.description'),
        alternates: { canonical: homeOf(locale) },
        openGraph: { type: 'profile', url: homeOf(locale), siteName: t('cv.name') },
        twitter: { card: 'summary_large_image' },
      });
    }
  });
});

describe('the profile markup', () => {
  it('names the person, the work and the profiles, with no contact detail and no photo', async () => {
    const t = textsIn('en');
    const cv = await readCv();
    const html = await home();
    const markup = html.match(/^<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
    expect(JSON.parse(markup ?? 'null')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      mainEntity: {
        '@type': 'Person',
        name: t('cv.name'),
        jobTitle: 'Product engineer',
        description: t('cv.summary'),
        sameAs: [
          'https://github.com/zigordev',
          'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239',
        ],
      },
    });
    expect(profileOf(cv).mainEntity).not.toHaveProperty('image');
    expect(profileOf(cv).mainEntity).not.toHaveProperty('email');
  });

  it('escapes every < so a text can never close the script', () => {
    expect(jsonLdOf({ name: '</script><script>' })).toBe(
      '{"name":"\\u003c/script>\\u003cscript>"}'
    );
    expect(JSON.parse(jsonLdOf({ name: '</script>' }))).toEqual({ name: '</script>' });
  });
});
