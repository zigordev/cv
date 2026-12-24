import { readFileSync } from 'node:fs';
import { nativeTheme } from '@zigordev/tokens/native';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../test/locale.ts';
import { textsIn } from '../../../test/texts.ts';
import { locales } from '../../i18n/locales.ts';
import { itemsOf, profiles, readCv, writtenOut } from './cv.ts';

describe('the CV', () => {
  it('shows each product in development by its logo, in that product’s own colours', async () => {
    const cv = await readCv();
    const coming = cv.projects.items.filter((project) => !project.live).map(({ mark }) => mark);
    const logos = (['gpool', 'trading-bot'] as const).map((product) => {
      const file = `/logo/${product}.svg`;
      const drawing = readFileSync(new URL(`../../../public${file}`, import.meta.url), 'utf8');
      const theme = nativeTheme({ mode: 'light', product });
      expect(drawing).toContain(`fill="${theme['color-accent-solid']}"`);
      expect(drawing).toContain(`color="${theme['color-accent-on']}"`);
      return { src: file };
    });
    expect(coming).toEqual(logos);
  });

  it.each(locales)('reads every part from the texts of %s', async (locale) => {
    testLocale.current = locale;
    const t = textsIn(locale);
    const cv = await readCv();
    expect(cv.name).toBe(t('cv.name'));
    expect(cv.jobTitle).toBe('Product engineer');
    expect(cv.download).toBe(t('cv.download'));
    expect(cv.send).toBe(t('cv.send'));
    expect(cv.nav).toEqual({
      label: t('cv.nav.label'),
      experience: t('cv.nav.experience'),
      projects: t('cv.nav.projects'),
      skills: t('cv.nav.skills'),
      menu: t('cv.nav.menu'),
      close: t('cv.nav.close'),
    });
    expect(cv.hero).toEqual({
      label: t('cv.hero.label'),
      title: t('cv.hero.title'),
    });
    expect(cv.experience.jobs.map((job) => job.id)).toEqual([
      'dehn',
      'wise',
      'ntt-data',
      'entelgy',
      'dominion',
    ]);
    expect(cv.experience.jobs[0]).toEqual({
      id: 'dehn',
      role: t('cv.experience.dehn.role'),
      org: 'DEHN',
      dates: t('cv.experience.dehn.dates'),
      summary: t('cv.experience.dehn.summary'),
      points: [t('cv.experience.dehn.point1'), t('cv.experience.dehn.point2')],
      stack: 'TypeScript · NestJS · Vue · Java · Spring · Angular · AWS · Docker',
    });
    expect(cv.experience.jobs.map((job) => job.points.length)).toEqual([2, 2, 1, 1, 2]);
    expect(new Set(cv.experience.jobs.map((job) => job.role)).size).toBe(2);
    expect(cv.projects.items.map((project) => [project.id, project.live])).toEqual([
      ['platform', true],
      ['toolkit', true],
      ['notifications', true],
      ['design-system', true],
      ['cv', true],
      ['gpool', false],
      ['trading-bot', false],
    ]);
    expect(cv.projects.items.map((project) => project.mark)).toEqual([
      { name: 'server' },
      { name: 'toolbox' },
      { name: 'bell' },
      { name: 'palette' },
      { src: '/icon.svg' },
      { src: '/logo/gpool.svg' },
      { src: '/logo/trading-bot.svg' },
    ]);
    expect(cv.skills.groups[3]?.items).toEqual(itemsOf(t('cv.skills.platform.items')));
    expect(cv.education.studies.map((study) => study.school)).toEqual([
      t('cv.education.mathematics.school'),
      t('cv.education.computerScience.school'),
    ]);
    expect(cv.languages.spoken.map((spoken) => spoken.level)).toEqual([
      t('cv.languages.spanish.level'),
      t('cv.languages.basque.level'),
      t('cv.languages.english.level'),
    ]);
    expect(cv.contact).toEqual({
      title: t('cv.contact.title'),
      profiles: [
        { company: 'github', label: 'GitHub', href: 'https://github.com/zigordev' },
        {
          company: 'linkedin',
          label: 'LinkedIn',
          href: 'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239',
        },
      ],
    });
  });

  it('keeps each profile at its address as a browser sends it, with its letters escaped', () => {
    for (const profile of profiles) {
      expect(new URL(profile.href).href).toBe(profile.href);
    }
  });

  it('writes an address out as people type it: no scheme, no www, every letter whole', () => {
    expect(writtenOut('https://cv.zigordev.com/es')).toBe('cv.zigordev.com/es');
    expect(writtenOut('https://github.com/zigordev')).toBe('github.com/zigordev');
    expect(writtenOut('https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239')).toBe(
      'linkedin.com/in/zigor-lópez-san-pelayo-728660239'
    );
  });

  it('splits a list of skills at its commas, trimmed, without empty items', () => {
    expect(itemsOf(' React, Next.js ,, Vue ,')).toEqual(['React', 'Next.js', 'Vue']);
  });
});
