import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = fileURLToPath(new URL('..', import.meta.url));

function formsIn(source: string): string[] {
  return [...source.matchAll(/<form\b(?:=>|[^>])*>/g)].map(([tag]) => tag);
}

function saysHowItIsSent(form: string): boolean {
  return /\s(?:method="(?:get|post)"|action=\{)/.test(form);
}

const forms = globSync('**/*.tsx', { cwd: src })
  .filter((file) => !file.includes('.test.'))
  .flatMap((file) =>
    formsIn(readFileSync(`${src}/${file}`, 'utf8')).map((form) => ({ file, form }))
  );

describe('every form', () => {
  it('names its method, or hands its action to React, so an early press puts nothing in the address', () => {
    expect(forms).not.toEqual([]);
    expect(forms.filter(({ form }) => !saysHowItIsSent(form))).toEqual([]);
  });
});

describe('the search for a form that does neither', () => {
  it('reads its whole tag, over several lines and past an arrow function', () => {
    const silent = '<form\n  onSubmit={(event) => save(event)}\n  noValidate\n>';

    expect(formsIn(`{count > 1 ? <p>many</p> : ${silent}<input /></form>}`)).toEqual([silent]);
    expect(saysHowItIsSent(silent)).toBe(false);
  });

  it('takes an address as the action for a form that forgot its method', () => {
    expect(saysHowItIsSent('<form action="/notes">')).toBe(false);
    expect(saysHowItIsSent('<form method="get" action="/notes">')).toBe(true);
    expect(saysHowItIsSent('<form action={keep} onSubmit={send}>')).toBe(true);
  });
});
