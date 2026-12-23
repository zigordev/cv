import { describe, expect, it } from 'vitest';
import { testFlags } from '../../../test/flags.ts';
import { testLocale } from '../../../test/locale.ts';
import { textsIn } from '../../../test/texts.ts';
import { locales } from '../../i18n/locales.ts';
import { itemsOf, profiles, readCv, readSearch, searchEntriesOf, writtenOut } from './cv.ts';

describe('the CV', () => {
  it.each(locales)('reads every part from the texts of %s', async (locale) => {
    testLocale.current = locale;
    const t = textsIn(locale);
    const cv = await readCv();
    expect(cv.name).toBe(t('cv.name'));
    expect(cv.jobTitle).toBe('Product engineer');
    expect(cv.download).toBe(t('cv.download'));
    expect(cv.send).toBe(t('cv.send'));
    expect(cv.summaryTitle).toBe(t('cv.summaryTitle'));
    expect(cv.hero).toEqual({
      label: t('cv.hero.label'),
      title: t('cv.hero.title'),
      lede: t('cv.hero.lede'),
    });
    expect(cv.experience.jobs.map((job) => job.id)).toEqual([
      'dehn',
      'wise',
      'everis',
      'entelgy',
      'dominion',
    ]);
    expect(cv.experience.jobs[0]).toEqual({
      id: 'dehn',
      role: t('cv.experience.dehn.role'),
      org: 'DEHN digital solutions GmbH',
      place: t('cv.experience.dehn.place'),
      dates: t('cv.experience.dehn.dates'),
      summary: t('cv.experience.dehn.summary'),
      points: [
        t('cv.experience.dehn.point1'),
        t('cv.experience.dehn.point2'),
        t('cv.experience.dehn.point3'),
      ],
    });
    expect(cv.experience.jobs.map((job) => job.points.length)).toEqual([3, 1, 0, 1, 2]);
    expect(cv.projects.items.map((project) => [project.id, project.live])).toEqual([
      ['platform', true],
      ['notifications', true],
      ['design-system', true],
      ['cv', false],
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
      text: t('cv.contact.text'),
      profiles: [
        { label: 'GitHub', href: 'https://github.com/zigordev' },
        {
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

describe('the search of the CV', () => {
  it('holds one entry per job, project, skill group and study, each named after its part', async () => {
    const cv = await readCv();
    const entries = searchEntriesOf(cv);
    expect(entries.map((entry) => entry.id)).toEqual([
      'experience-dehn',
      'experience-wise',
      'experience-everis',
      'experience-entelgy',
      'experience-dominion',
      'projects-platform',
      'projects-notifications',
      'projects-design-system',
      'projects-cv',
      'skills-languages',
      'skills-front-end',
      'skills-backend',
      'skills-platform',
      'education-mathematics',
      'education-computer-science',
    ]);
    const t = textsIn('en');
    expect(entries[0]).toEqual({
      id: 'experience-dehn',
      kind: 'experience',
      label: `${t('cv.experience.dehn.role')} · DEHN digital solutions GmbH`,
      description: `${t('cv.experience.dehn.dates')} · ${t('cv.experience.dehn.place')}`,
      words: expect.stringContaining(t('cv.experience.dehn.point3')),
    });
    expect(entries[6]?.words).toContain('pg-boss');
    expect(entries[10]?.description).toBe(itemsOf(t('cv.skills.frontEnd.items')).join(' · '));
  });

  it('gives the search its texts, its parts to go to and the address of the home page', async () => {
    testLocale.current = 'eu';
    const t = textsIn('eu');
    const cv = await readCv();
    const search = await readSearch(cv, '/eu');
    expect(search.home).toBe('/eu');
    expect(search.askable).toBe(false);
    expect(search.texts).toEqual({
      label: t('search.label'),
      placeholder: t('search.placeholder'),
      shortPlaceholder: t('search.shortPlaceholder'),
      button: t('search.button'),
      close: t('search.close'),
      empty: t('search.empty'),
      goTo: t('search.goTo'),
    });
    expect(search.kinds).toEqual({
      experience: t('cv.experience.title'),
      projects: t('cv.projects.title'),
      skills: t('cv.skills.title'),
      education: t('cv.education.title'),
    });
    expect(search.places).toEqual([
      { id: 'experience', label: t('cv.nav.experience'), icon: 'briefcase' },
      { id: 'projects', label: t('cv.nav.projects'), icon: 'layers' },
      { id: 'skills', label: t('cv.nav.skills'), icon: 'wrench' },
      { id: 'contact', label: t('cv.nav.contact'), icon: 'mail' },
    ]);
    expect(search.entries).toEqual(searchEntriesOf(cv));
  });

  it('offers Ask, and says so in the field, once the flag cv-ask is on', async () => {
    testLocale.current = 'es';
    testFlags.askOn = true;
    const t = textsIn('es');
    const search = await readSearch(await readCv(), '/es');
    expect(search.askable).toBe(true);
    expect(search.texts).toMatchObject({
      placeholder: t('search.ask.placeholder'),
      shortPlaceholder: t('search.ask.shortPlaceholder'),
      empty: t('search.ask.empty'),
      button: t('search.button'),
    });
  });
});
