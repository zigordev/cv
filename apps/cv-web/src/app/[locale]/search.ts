import { foldForSearch } from '@zigordev/ui';
import type { SearchEntry } from './cv.ts';

const stopWords = new Set(
  [
    'the a an and or of in on at to for is are was were what where which who how does do did',
    'has have been be with my your it its this that about',
    'el la los las un una y o de del en por para que como donde cual quien se ha han sido con',
    'su sus es son lo al mi tu sobre',
    'eta edo da dira zer non nola zein nor bat ere du dut nire zure hau hori',
  ]
    .join(' ')
    .split(' ')
);

export function termsOf(query: string): string[] {
  const words = foldForSearch(query)
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((word) => word.length > 1 && !stopWords.has(word));
  return [...new Set(words)];
}

export function findEntries(
  entries: readonly SearchEntry[],
  query: string,
  limit = 7
): SearchEntry[] {
  const terms = termsOf(query);
  if (terms.length === 0) {
    return [];
  }
  return entries
    .map((entry) => {
      const words = foldForSearch(entry.words);
      return { entry, found: terms.filter((term) => words.includes(term)).length };
    })
    .filter(({ found }) => found > 0)
    .sort((first, second) => second.found - first.found)
    .slice(0, limit)
    .map(({ entry }) => entry);
}
