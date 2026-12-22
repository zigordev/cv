import { describe, expect, it } from 'vitest';
import { defaultLocale, isLocale } from './locales.ts';

describe('isLocale', () => {
  it('knows English and Spanish, by their short tags, and nothing else', () => {
    expect(isLocale('en')).toBe(true);
    expect(isLocale('es')).toBe(true);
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
