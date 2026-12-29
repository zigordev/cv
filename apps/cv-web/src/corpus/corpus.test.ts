import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cvIn } from '../print/document.ts';
import { corpusIn, corpusModule } from './corpus.ts';

const apiCopy = new URL('../../../cv-api/src/generated/corpus.ts', import.meta.url);

describe('the corpus that Ask answers from', () => {
  it('is the copy the API carries, so the API answers from the texts the pages show', () => {
    const written = readFileSync(apiCopy, 'utf8');

    expect(
      written,
      'The API answers from an old copy of the texts. Run pnpm --dir apps/cv-web run corpus, and commit what it writes.'
    ).toBe(corpusModule());
  });

  it('has one block for the summary, each job, project, skill group and degree, and the languages', () => {
    const cv = cvIn('en');
    const corpus = corpusIn('en');

    expect(corpus.blocks).toHaveLength(
      1 +
        cv.experience.jobs.length +
        cv.projects.items.length +
        cv.skills.groups.length +
        cv.education.studies.length +
        1
    );
    expect(corpus.title).toBe('Zigor López · CV');
    expect(corpus.context).toBe(
      'Language of this CV: English. Each content block is one self-contained part of the CV.'
    );
    for (const block of corpus.blocks) {
      expect(block.text.trim()).not.toBe('');
      expect(block.label.trim()).not.toBe('');
    }
  });

  it('links each block to its place, in the language of its words', () => {
    const english = corpusIn('en').blocks.map((block) => block.path);
    const spanish = corpusIn('es').blocks.map((block) => block.path);

    expect(english).toContain('/');
    expect(english).toContain('/#experience-dehn');
    expect(english).toContain('/projects/platform');
    expect(english).toContain('/#skills-databases');
    expect(english).toContain('/#education-computer-science');
    expect(english).toContain('/#languages');
    expect(spanish).toContain('/es');
    expect(spanish).toContain('/es#experience-dehn');
    expect(spanish).toContain('/es/projects/design-system');
    expect(corpusIn('es').context).toContain('Language of this CV: Spanish.');
  });

  it("holds a job's employer, dates and stack, a line for each product, and how a project works", () => {
    const blocks = corpusIn('en').blocks;
    const dehn = blocks.find((block) => block.path === '/#experience-dehn');
    const platform = blocks.find((block) => block.path === '/projects/platform');

    expect(dehn?.label).toBe('Experience · DEHN');
    expect(dehn?.text).toContain('Full-stack engineer, DEHN, Sep 2022');
    expect(dehn?.text).toContain('IEC\u00a062305');
    expect(dehn?.text.split('\n')).toEqual([
      expect.stringMatching(/^Full-stack engineer, DEHN, .+\.$/),
      expect.stringMatching(/^Build DEHNrisk, .+\. Rebuilt the platform .+\.$/),
      expect.stringMatching(/^Build DEHNproject, .+\.$/),
      expect.stringMatching(/^Build DEHNplan Viewer, .+\.$/),
      expect.stringMatching(/^Stack: TypeScript · NestJS · .+\.$/),
    ]);
    expect(platform?.label).toBe('Projects · Platform');
    expect(platform?.text).toMatch(/\nStack: .+\nHow it works:\nHow a visit reaches a product\. /);
    expect(platform?.text).toContain(' 3. Tunnel: ');
    expect(platform?.text).toContain('\nWhat each piece is for:\nCloudflare: ');
    expect(platform?.text.split('\n')).toHaveLength(2 + 1 + 4 + 1 + 11);
  });

  it('says that a project is in development, and leads to its row, as it has no page of its own', () => {
    const gpool = corpusIn('en').blocks.find((block) => block.path === '/#projects-gpool');
    const spanish = corpusIn('es').blocks.map((block) => block.path);

    expect(gpool?.label).toBe('Projects · Gpool');
    expect(gpool?.text).toMatch(/^Gpool \(Product, In development\)\. .+\.\nStack: .+$/);
    expect(spanish).toContain('/es#projects-trading-bot');
  });

  it('ends every sentence it joins with a stop, and adds none after one', () => {
    const [start] = corpusIn('en').blocks;

    expect(start?.text).toBe(
      'Zigor López. Product engineer · Bilbao, Spain. Simplicity leaves room for appreciation.'
    );
    expect(start?.label).toBe('Zigor López');
    expect(start?.path).toBe('/');
  });
});
