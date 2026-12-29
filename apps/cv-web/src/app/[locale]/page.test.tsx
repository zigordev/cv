import { IconTile } from '@zigordev/ui';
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
import { ProductLogo } from './product-logo.tsx';
import { hasProjectPage } from './projects/[project]/project-pages.ts';
import { stackLine } from './stack-line.ts';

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
    expect(
      [...html.matchAll(/<section id="([^"]+)" tabindex="-1" class="[^"]+" ([^>]+)>/g)].map(
        (section) => section.slice(1)
      )
    ).toEqual(
      ['experience', 'projects', 'skills', 'education', 'languages'].map((id) => [
        id,
        'data-variant="label" data-layout="aside"',
      ])
    );
    for (const entry of [
      'experience-dehn',
      'experience-dominion',
      'projects-design-system',
      'skills-frameworks',
      'education-computer-science',
    ]) {
      expect(html).toContain(`id="${entry}" tabindex="-1"`);
    }
    expect(html).toContain(asHtml(t('cv.experience.dominion.point2')));
    expect(html).toContain(asHtml(t('cv.projects.cv.description')));
    expect(html).toContain('Fastify\u00a0· Kafka\u00a0· PostgreSQL\u00a0· pg-\u2060boss');
    expect(html).not.toContain('/photo');
  });

  it('leads a job with the kind of work, then says the company and the dates, and ends with its stack', async () => {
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
        `<h3 class="ds-timeline__title">${asHtml(t('cv.experience.dehn.role'))} <span class="[^"]+">· DEHN</span></h3>`
      )
    );
    expect(job).not.toContain('ds-timeline__place');
    expect(job).toMatch(
      /<\/div><p class="[^"]+">TypeScript\u00a0· NestJS\u00a0· Vue\u00a0· Java\u00a0· Spring\u00a0· Angular\u00a0· AWS\u00a0· Docker<\/p>/
    );
    expect(html.split('class="ds-timeline" data-variant="rows"').length - 1).toBe(2);
  });

  it("puts a job's products on one level, each with its own points inside", async () => {
    const t = textsIn('en');
    const html = await home();
    const job = html.slice(
      html.indexOf('id="experience-dehn"'),
      html.indexOf('id="experience-wise"')
    );
    const blocks = [...job.matchAll(/<div class="[^"]+"><p class="[^"]+">(.*?)<\/div>/g)].map(
      ([, block]) => block?.replace(/ class="[^"]+"/g, '')
    );

    expect(blocks).toEqual([
      `${asHtml(t('cv.experience.dehn.dehnRisk.summary'))}</p><ul><li>${asHtml(t('cv.experience.dehn.dehnRisk.point1'))}</li></ul>`,
      `${asHtml(t('cv.experience.dehn.dehnProject.summary'))}</p>`,
      `${asHtml(t('cv.experience.dehn.dehnPlanViewer.summary'))}</p>`,
    ]);
  });

  it('shows the skills as four plain lists', async () => {
    const cv = await readCv();
    const html = await home();
    const skills = html.slice(html.indexOf('id="skills"'), html.indexOf('id="education"'));

    expect(skills).not.toContain('<p');
    expect(cv.skills.groups.map((group) => [group.name, group.items])).toEqual([
      ['Languages', ['TypeScript', 'JavaScript', 'Rust', 'Java']],
      ['Frameworks', ['NestJS', 'Spring Boot', 'Node.js', 'Next.js', 'React', 'Vue', 'Angular']],
      ['Databases', ['SQL', 'NoSQL']],
      ['Platform & infra', ['Docker', 'AWS', 'Kafka', 'Terraform']],
    ]);
    for (const group of cv.skills.groups) {
      expect(skills).toContain(`<h3>${asHtml(group.name)}</h3><ul`);
      for (const item of group.items) expect(skills).toContain(`>${asHtml(item)}</span>`);
    }
  });

  it('shows each language over how well it is spoken', async () => {
    const cv = await readCv();
    const html = await home();
    const languages = html.slice(html.indexOf('id="languages"'));
    const titles = languages.match(/<div class="ds-card__title">.*?<\/div>/g) ?? [];

    expect(titles).toHaveLength(cv.languages.spoken.length);
    cv.languages.spoken.forEach((spoken, index) => {
      expect(titles[index]).toMatch(
        new RegExp(`>${spoken.name} <span[^>]*>${spoken.level}</span></div>$`)
      );
    });
  });

  it('starts the hero with the name while Ask takes its room in the top bar of a phone, and holds no Ask of its own', async () => {
    const t = textsIn('en');
    const label = /<p class="ds-hero__label">(.*?)<\/p>/;
    expect((await home()).match(label)?.[1]).toBe(asHtml(t('cv.hero.label')));

    testFlags.askOn = true;

    const html = await home();
    expect(html.match(label)?.[1]).toMatch(
      new RegExp(
        `^<span class="[^"]+">${asHtml(t('cv.name'))}</span> ${asHtml(t('cv.hero.label'))}$`
      )
    );
    expect(html).not.toContain('ds-search-bar');
  });

  it('links the title of every live project to its page, in the language of the page', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const cv = await readCv();
      const html = await home();
      const prefix = locale === 'en' ? '' : `/${locale}`;
      for (const project of cv.projects.items.filter((item) => item.live)) {
        expect(html).toContain(
          `<a href="${prefix}/projects/${project.id}">${asHtml(project.title)}</a></h3>`
        );
      }
    }
  });

  it('names a project in development with no link, because it has no page yet', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const cv = await readCv();
      const html = await home();
      const coming = cv.projects.items.filter((item) => !item.live);
      expect(coming.map((project) => project.id)).toEqual(['gpool', 'trading-bot']);
      for (const project of coming) {
        expect(hasProjectPage(project)).toBe(false);
        expect(html).toContain(`<h3 class="ds-entry__title">${asHtml(project.title)}</h3>`);
        expect(html).not.toContain(`/projects/${project.id}"`);
      }
    }
  });

  it('lists the projects a row each, with an icon, and a product with its own logo', async () => {
    const cv = await readCv();
    const html = await home();
    const rows = html
      .slice(html.indexOf('id="projects"'), html.indexOf('id="skills"'))
      .split('<li ')
      .slice(1);
    expect(rows).toHaveLength(cv.projects.items.length);
    for (const [index, project] of cv.projects.items.entries()) {
      const mark = renderToStaticMarkup(
        'logo' in project.mark ? (
          <ProductLogo name={project.mark.logo} />
        ) : (
          <IconTile name={project.mark.icon} />
        )
      );
      expect(rows[index]).toContain(`id="projects-${project.id}" tabindex="-1"`);
      expect(rows[index]).toContain(`<div class="ds-entry__lead">${mark}</div>`);
      expect(rows[index]).toContain(`<p>${asHtml(project.description)}</p>`);
      expect(rows[index]).toContain(`>${asHtml(stackLine(project.stack))}</p>`);
      expect(rows[index]).toContain(`>${asHtml(project.status)}</span>`);
    }
  });

  it('leaves the PDF, the message and the profiles to the top bar', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const html = (await home()).split('</script>').at(-1);
      expect(html).toContain(asHtml(textsIn(locale)('cv.hero.title')));
      expect(html).not.toContain(pdfPathOf(locale));
      expect(html).not.toContain('/contact"');
      expect(html).not.toContain('https://');
      expect(html).not.toContain('class="ds-button"');
    }
  });

  it('says it all in Spanish', async () => {
    testLocale.current = 'es';
    const t = textsIn('es');
    const html = await home();
    expect(html).toContain(asHtml(t('cv.hero.title')));
    expect(html).toContain(asHtml(t('cv.experience.wise.point1')));
    expect(html).toContain(asHtml(t('cv.skills.databases.name')));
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
        description: t('cv.hero.label'),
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
