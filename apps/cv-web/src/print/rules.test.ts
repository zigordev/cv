import { describe, expect, it } from 'vitest';
import type { Cv, Job } from '../app/[locale]/cv.ts';
import { type Locale, locales } from '../i18n/locales.ts';
import { cvIn, spokenOf, titleOf } from './document.ts';
import {
  brokenRules,
  contactLineOf,
  datesBroken,
  jobLineOf,
  orderBroken,
  type ReadPdf,
  sectionsOf,
  sentencesOf,
  shapeOf,
  spanOf,
  standardNames,
  textOf,
} from './rules.ts';

function firstPage(cv: Cv, locale: Locale): string[] {
  return [
    cv.name,
    cv.hero.label,
    contactLineOf(cv, locale),
    cv.experience.title,
    ...cv.experience.jobs.flatMap((job) => [jobLineOf(job), ...sentencesOf(job), job.stack]),
    cv.skills.title,
    ...cv.skills.groups.map((group) => `${group.name}: ${group.items.join(', ')}`),
    cv.education.title,
    ...cv.education.studies.map((study) => `${study.degree}, ${study.school} ${study.dates}`),
    cv.languages.title,
    spokenOf(cv, locale),
  ];
}

function secondPage(cv: Cv): string[] {
  return [
    cv.projects.title,
    ...cv.projects.items.flatMap((project) => [
      `${project.title} · ${project.kind} ${project.status}`,
      project.description,
      project.stack,
    ]),
  ];
}

function cleanPdf(cv: Cv, locale: Locale): ReadPdf {
  return {
    title: titleOf(cv),
    language: locale,
    tagged: true,
    fonts: 6,
    type3Fonts: 0,
    colors: ['#25262a', '#255ced'],
    outline: [cv.name, ...sectionsOf(cv)],
    pages: [firstPage(cv, locale), secondPage(cv)],
  };
}

function withJobs(cv: Cv, dates: readonly string[]): Cv {
  return {
    ...cv,
    experience: {
      ...cv.experience,
      jobs: cv.experience.jobs.map((job, index) => ({ ...job, dates: dates[index] ?? job.dates })),
    },
  };
}

const cv = cvIn('en');
const clean = cleanPdf(cv, 'en');

function brokenBy(change: Partial<ReadPdf>): string[] {
  return brokenRules({ ...clean, ...change }, cv, 'en');
}

describe('the rules of the PDF', () => {
  it.each(locales)('let through a clean print of the CV in %s', (locale) => {
    expect(brokenRules(cleanPdf(cvIn(locale), locale), cvIn(locale), locale)).toEqual([]);
  });

  it('keep the standard section names, in every language', () => {
    for (const locale of locales) {
      expect(sectionsOf(cvIn(locale))).toEqual(standardNames[locale]);
    }
  });

  it('fail a file with Type 3 fonts, or one whose fonts the check cannot see', () => {
    expect(brokenBy({ type3Fonts: 5 })).toEqual([
      'Type 3 fonts show, whose letters are drawn as shapes: 5 in all',
    ]);
    expect(brokenBy({ fonts: 0 })).toEqual([
      'the check finds no font in the file, so it cannot see what kind each one is',
    ]);
  });

  it('fail a text in a third colour, such as a grey', () => {
    expect(brokenBy({ colors: ['#25262a', '#66696f', '#255ced'] })).toEqual([
      'the text shows in 3 colours, not in one ink with the accent for the headings: #25262a, #66696f, #255ced',
    ]);
  });

  it('fail a file without the title, the language, the tags or the bookmarks', () => {
    expect(brokenBy({ title: 'zigor-lopez-cv.pdf' })).toEqual([
      'the title is "zigor-lopez-cv.pdf", not "Zigor López, CV"',
    ]);
    expect(brokenBy({ language: '' })).toEqual(['the language is "", not "en"']);
    expect(brokenBy({ tagged: false })).toEqual(['the file is not tagged']);
    expect(brokenBy({ outline: [] })).toEqual([
      'the bookmarks read "", not "Zigor López, Experience, Skills, Education, Languages, Projects"',
    ]);
  });

  it('fail a section with a name of its own', () => {
    const renamed = { ...cv, skills: { ...cv.skills, title: 'Toolbox' } };
    expect(brokenRules(cleanPdf(renamed, 'en'), renamed, 'en')).toEqual([
      'the section "Toolbox" is not the standard name "Skills"',
    ]);
  });

  it('fail lines out of reading order, or missing', () => {
    const [name = '', label = '', contact = '', ...rest] = firstPage(cv, 'en');
    expect(brokenBy({ pages: [[name, contact, label, ...rest], secondPage(cv)] })).toEqual([
      '"cv.zigordev.com · github.com/zigordev · linkedin.com/in/zigor-lópez-san-pelayo-728660239" comes too early, out of reading order',
    ]);
    expect(brokenBy({ pages: [[name, label, ...rest], secondPage(cv)] })).toEqual([
      'no line reads "cv.zigordev.com · github.com/zigordev · linkedin.com/in/zigor-lópez-san-pelayo-728660239"',
    ]);
  });

  it('fail projects that do not start page 2', () => {
    expect(brokenBy({ pages: [[...firstPage(cv, 'en'), ...secondPage(cv)]] })).toEqual([
      'the file has 1 page, not 2',
      'page 2 starts with "", not "Projects"',
    ]);
    expect(brokenBy({ pages: [firstPage(cv, 'en'), [], secondPage(cv)] })).toEqual([
      'the file has 3 pages, not 2',
      'page 2 starts with "", not "Projects"',
    ]);
  });

  it('fail a page header or footer: the name again, or page numbers', () => {
    expect(brokenBy({ pages: [firstPage(cv, 'en'), [...secondPage(cv), cv.name]] })).toEqual([
      'the name shows on 2 lines, so a page header or footer repeats it',
    ]);
    expect(
      brokenBy({
        pages: [
          [...firstPage(cv, 'en'), '1'],
          [...secondPage(cv), '2 / 2'],
        ],
      })
    ).toEqual(['page numbers show: 1, 2 / 2']);
  });

  it('fail a job whose dates sit on a line of their own', () => {
    const [job] = cv.experience.jobs as [Job];
    const lines = firstPage(cv, 'en').flatMap((line) =>
      line === jobLineOf(job) ? [`${job.role}, ${job.org}`, job.dates] : [line]
    );
    expect(brokenBy({ pages: [lines, secondPage(cv)] })).toEqual([
      `no line reads "${jobLineOf(job)}"`,
    ]);
  });

  it('fail an email address or a phone number', () => {
    const withContact = (extra: string) => [
      firstPage(cv, 'en').map((line) => (line === cv.hero.label ? `${line}${extra}` : line)),
      secondPage(cv),
    ];
    expect(brokenBy({ pages: withContact(' · name@example.com') })).toContain(
      'an email address shows'
    );
    expect(brokenBy({ pages: withContact(' · +34 600 000 000') })).toContain(
      'a phone number shows'
    );
  });

  it('let a long number through in the address of a profile, and nowhere else', () => {
    const profiled: Cv = {
      ...cv,
      contact: {
        ...cv.contact,
        profiles: [
          {
            company: 'linkedin',
            label: 'Profile',
            href: 'https://example.com/in/someone-123456789',
          },
        ],
      },
    };
    const pdf = cleanPdf(profiled, 'en');
    expect(brokenRules(pdf, profiled, 'en')).toEqual([]);
    const pages = pdf.pages.map((lines) =>
      lines.map((line) => (line === profiled.languages.title ? `${line} 123456789` : line))
    );
    expect(brokenRules({ ...pdf, pages }, profiled, 'en')).toContain('a phone number shows');
  });

  it('fail joined letters and split words', () => {
    const text = cv.experience.jobs[1]?.work[0]?.summary ?? '';
    const joined = firstPage(cv, 'en').map((line) =>
      line === text ? line.replace('Definitive', 'De\uFB01nitive') : line
    );
    expect(brokenBy({ pages: [joined, secondPage(cv)] })).toEqual([
      'joined letters show, such as "\uFB01": 1 in all',
      `the text "${text}" is missing or split`,
    ]);
    const split = firstPage(cv, 'en').map((line) =>
      line === text ? line.replace('distributed', 'distri buted') : line
    );
    expect(brokenBy({ pages: [split, secondPage(cv)] })).toEqual([
      `the text "${text}" is missing or split`,
    ]);
  });
});

describe('the dates of the jobs', () => {
  it('pass one format with one word for now, in each language', () => {
    for (const locale of locales) {
      expect(datesBroken(cvIn(locale).experience.jobs)).toEqual([]);
    }
  });

  it('fail starts in two formats, open ends in two words, or a span without its two ends', () => {
    expect(datesBroken(withJobs(cv, ['09/2022 — Present']).experience.jobs)).toEqual([
      "the jobs' dates start in 2 formats",
    ]);
    expect(
      datesBroken(withJobs(cv, ['Sep 2022 — Present', 'Dec 2021 — Now']).experience.jobs)
    ).toEqual(["the jobs' open ends read 2 ways: Present, Now"]);
    expect(datesBroken(withJobs(cv, ['Since Sep 2022']).experience.jobs)).toEqual([
      'the dates of dehn are not a start and an end: Since Sep 2022',
    ]);
  });

  it('read the shape of a date the same in every language', () => {
    expect(shapeOf('Sep 2022')).toBe(shapeOf('Abr 2021'));
    expect(shapeOf('Sep 2022')).not.toBe(shapeOf('09/2022'));
    expect(spanOf('Sep 2022 — Present')).toEqual(['Sep 2022', 'Present']);
    expect(spanOf('2013 - 2017')).toBeNull();
  });
});

describe('the reading of lines', () => {
  it('joins lines with a space, and a word broken after its hyphen without one', () => {
    expect(textOf(['Full-', 'stack product', 'engineer'])).toBe('Full-stack product engineer');
    expect(textOf([])).toBe('');
  });

  it('finds the order of lines, and names the first one out of place', () => {
    expect(orderBroken(['a', 'b', 'c'], ['a', 'c'])).toEqual([]);
    expect(orderBroken(['a', 'c', 'b'], ['a', 'b', 'c'])).toEqual([
      '"c" comes too early, out of reading order',
    ]);
    expect(orderBroken(['a'], ['a', 'b', 'c'])).toEqual(['no line reads "b"', 'no line reads "c"']);
  });
});
