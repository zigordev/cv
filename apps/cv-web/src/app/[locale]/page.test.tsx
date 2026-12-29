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
import { hasProjectPage } from './projects/[project]/project-pages.ts';
import { stackLine } from './stack-line.ts';
import { SystemProvider } from './system.client.tsx';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({}),
}));

async function home(): Promise<string> {
  const locale = testLocale.current;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
      <SystemProvider first="platform">{await Home()}</SystemProvider>
    </NextIntlClientProvider>
  );
}

function partOf(html: string, id: string, next: string): string {
  return html.slice(html.indexOf(`id="${id}"`), html.indexOf(`id="${next}"`));
}

function plain(html: string): string {
  return html.replace(/ class="[^"]*"/g, '');
}

describe('the home page', () => {
  it('opens with the name, the work and the owner’s line, then every part of the CV with an address', async () => {
    const t = textsIn('en');
    const html = plain(await home());
    expect(html).toContain(
      `<header><h1>${asHtml(t('cv.name'))}</h1><p>${asHtml(t('cv.hero.label'))}</p><p>${asHtml(t('cv.hero.title'))}</p></header>`
    );
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(
      [...html.matchAll(/<section id="([^"]+)" tabindex="-1" [^>]*data-layout="aside">/g)].map(
        ([, id]) => id
      )
    ).toEqual(['experience', 'skills', 'education', 'languages']);
    for (const entry of [
      'projects',
      'experience-dehn',
      'experience-dominion',
      'projects-design-system',
      'skills-frameworks',
      'education-computer-science',
    ]) {
      expect(html).toContain(`id="${entry}" tabindex="-1"`);
    }
    expect(html).toContain(asHtml(t('cv.experience.dominion.point2')));
    expect(html).not.toContain('/photo');
  });

  it('lists the jobs before anything else, each leading to its full text further down', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const cv = await readCv();
      const html = plain(await home());
      const list = html.slice(html.indexOf('<nav aria-labelledby="jobs">'), html.indexOf('</nav>'));
      expect(list).toContain(`<p id="jobs">${asHtml(cv.experience.title)}</p>`);
      expect(cv.experience.jobs).toHaveLength(5);
      expect([...list.matchAll(/<li>(.*?)<\/li>/g)].map(([, row]) => row)).toEqual(
        cv.experience.jobs.map(
          (job) =>
            `<a href="#experience-${job.id}"><span>${asHtml(job.org)}</span> <span>${asHtml(job.role)}</span> <span>${asHtml(job.dates)}</span></a>`
        )
      );
      expect(html.indexOf('id="jobs"')).toBeLessThan(html.indexOf('id="projects"'));
    }
  });

  it('names the company, the work and the dates of a job, and ends it with its stack', async () => {
    const t = textsIn('en');
    const job = plain(partOf(await home(), 'experience-dehn', 'experience-wise'));
    expect(job).toContain(
      `<header><h3><span>DEHN</span></h3><p>${asHtml(t('cv.experience.dehn.role'))}</p><p>${asHtml(t('cv.experience.dehn.dates'))}</p></header>`
    );
    expect(job).toContain(
      '<p>TypeScript\u00a0· NestJS\u00a0· Vue\u00a0· Java\u00a0· Spring\u00a0· Angular\u00a0· AWS\u00a0· Docker</p></div></article>'
    );
  });

  it("puts a job's products on one level, each with its own points inside", async () => {
    const t = textsIn('en');
    const job = plain(partOf(await home(), 'experience-dehn', 'experience-wise'));
    const blocks = [...job.matchAll(/<div><p>(.*?)<\/div>/g)].map(([, block]) => block);

    expect(blocks).toEqual([
      `${asHtml(t('cv.experience.dehn.dehnRisk.summary'))}</p><ul><li>${asHtml(t('cv.experience.dehn.dehnRisk.point1'))}</li></ul>`,
      `${asHtml(t('cv.experience.dehn.dehnProject.summary'))}</p>`,
      `${asHtml(t('cv.experience.dehn.dehnPlanViewer.summary'))}</p>`,
    ]);
  });

  it('shows the skills as four plain lines', async () => {
    const cv = await readCv();
    const skills = plain(partOf(await home(), 'skills', 'education'));

    expect(cv.skills.groups.map((group) => [group.name, group.items])).toEqual([
      ['Languages', ['TypeScript', 'JavaScript', 'Rust', 'Java']],
      ['Frameworks', ['NestJS', 'Spring Boot', 'Node.js', 'Next.js', 'React', 'Vue', 'Angular']],
      ['Databases', ['SQL', 'NoSQL']],
      ['Platform & infra', ['Docker', 'AWS', 'Kafka', 'Terraform']],
    ]);
    for (const group of cv.skills.groups) {
      expect(skills).toContain(
        `<div id="skills-${group.id}" tabindex="-1"><h3><span>${asHtml(group.name)}</span></h3><p>${asHtml(group.items.join(', '))}</p></div>`
      );
    }
  });

  it('shows each language over how well it is spoken', async () => {
    const cv = await readCv();
    const html = plain(await home());

    expect(cv.languages.spoken).toHaveLength(3);
    expect(html.slice(html.indexOf('id="languages"'))).toContain(
      cv.languages.spoken
        .map(({ name, level }) => `<div><h3>${asHtml(name)}</h3><p>${asHtml(level)}</p></div>`)
        .join('')
    );
  });

  it('holds no Ask of its own, with cv-ask on', async () => {
    testFlags.askOn = true;

    expect(await home()).not.toContain('ds-search-bar');
  });

  it('draws every project as a layer that leads to its page, and one in development to its text here', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const cv = await readCv();
      const html = plain(await home());
      const drawing = html.slice(
        html.indexOf(`<nav aria-label="${asHtml(cv.projects.title)}">`),
        html.indexOf('</svg></nav>')
      );
      const prefix = locale === 'en' ? '' : `/${locale}`;
      const links = [...drawing.matchAll(/<a ([^>]*)>/g)].map(([, attributes = '']) => ({
        name: attributes.match(/aria-label="([^"]*)"/)?.[1],
        href: attributes.match(/href="([^"]*)"/)?.[1],
        chosen: attributes.includes('aria-current="true"'),
        planned: attributes.includes('data-planned'),
      }));
      const planned = cv.projects.items.filter((project) => !project.live);

      expect(planned.map((project) => project.id)).toEqual(['gpool', 'trading-bot']);
      expect(planned.some(hasProjectPage)).toBe(false);
      expect(links).toHaveLength(cv.projects.items.length);
      expect(links).toEqual(
        expect.arrayContaining(
          cv.projects.items.map((project) => ({
            name: asHtml(`${project.title}, ${project.kind}`),
            href: project.live ? `${prefix}/projects/${project.id}` : `#projects-${project.id}`,
            chosen: project.id === 'platform',
            planned: !project.live,
          }))
        )
      );
    }
  });

  it('says of every project what it is, its status, its stack and where to see how it works', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      const cv = await readCv();
      const html = plain(await home());
      const prefix = locale === 'en' ? '' : `/${locale}`;
      expect(html).toContain(
        `<h2>${asHtml(cv.projects.title)}</h2><p>${asHtml(cv.projects.lede)}</p>`
      );
      for (const project of cv.projects.items) {
        const from = html.indexOf(`<article id="projects-${project.id}" tabindex="-1"`);
        const text = html.slice(from, html.indexOf('</article>', from));
        expect(text.includes('data-chosen')).toBe(project.id === 'platform');
        expect(text).toContain(
          `<h3>${asHtml(project.title)} <span${project.live ? ' data-live=""' : ''}>${asHtml(project.status)}</span></h3><p>${asHtml(project.kind)}</p><p>${asHtml(project.description)}</p><p>${asHtml(stackLine(project.stack))}</p>`
        );
        if (project.live) {
          expect(text).toContain(
            `<a aria-label="${asHtml(`${t('projectPage.how')}: ${project.title}`)}" href="${prefix}/projects/${project.id}">${asHtml(t('projectPage.how'))}<svg`
          );
        } else {
          expect(text).not.toContain('<a ');
        }
      }
    }
  });

  it('leaves the PDF, the message and the profiles to the top bar', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const html = (await home()).split('</script>').at(-1);
      expect(html).toContain(asHtml(textsIn(locale)('cv.name')));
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
