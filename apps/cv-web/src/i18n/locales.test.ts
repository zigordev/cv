import { describe, expect, it } from 'vitest';
import { defaultLocale, homeOf, isLocale, pathIn } from './locales.ts';

describe('isLocale', () => {
  it('knows English, Spanish and Basque, by their short tags, and nothing else', () => {
    expect(isLocale('en')).toBe(true);
    expect(isLocale('es')).toBe(true);
    expect(isLocale('eu')).toBe(true);
    expect(isLocale('es-ES')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(7)).toBe(false);
  });
});

describe('defaultLocale', () => {
  it('is English, the language of an address without one', () => {
    expect(defaultLocale).toBe('en');
  });
});

describe('homeOf', () => {
  it('is the bare address in English and the language prefix in the others', () => {
    expect(homeOf('en')).toBe('/');
    expect(homeOf('es')).toBe('/es');
    expect(homeOf('eu')).toBe('/eu');
  });
});

describe('pathIn', () => {
  it('puts the language before the path, except in English', () => {
    expect(pathIn('en', '/contact')).toBe('/contact');
    expect(pathIn('es', '/contact')).toBe('/es/contact');
    expect(pathIn('eu', '/projects/cv')).toBe('/eu/projects/cv');
  });

  it('gives the home page of each language for the bare address', () => {
    expect(pathIn('en', '/')).toBe('/');
    expect(pathIn('es', '/')).toBe('/es');
    expect(pathIn('eu', '/')).toBe('/eu');
  });
});
