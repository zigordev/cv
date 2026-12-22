import { describe, expect, it } from 'vitest';
import type { SearchEntry } from './cv.ts';
import { findEntries, termsOf } from './search.ts';

function entry(id: string, words: string): SearchEntry {
  return { id, kind: 'skills', label: id, description: '', words };
}

describe('the words of a search', () => {
  it('fold case and accents, and drop single letters, repeats and the small words of each language', () => {
    expect(termsOf('Migración a NestJS y la nube, NESTJS')).toEqual([
      'migracion',
      'nestjs',
      'nube',
    ]);
    expect(termsOf('What did he build with Kafka?')).toEqual(['he', 'build', 'kafka']);
    expect(termsOf('Zer egin du Kafka eta Rust erabiliz')).toEqual([
      'egin',
      'kafka',
      'rust',
      'erabiliz',
    ]);
    expect(termsOf('C++ or C#')).toEqual(['c++', 'c#']);
    expect(termsOf(' the  a  y ')).toEqual([]);
  });
});

describe('finding entries', () => {
  const entries = [
    entry('first', 'Kafka PostgreSQL'),
    entry('second', 'Kafka Fastify PostgreSQL'),
    entry('third', 'Migración de una plataforma'),
    entry('fourth', 'Fastify'),
  ];

  it('ranks the entries by how many words they hold, keeping the CV order on a tie', () => {
    expect(findEntries(entries, 'fastify kafka').map(({ id }) => id)).toEqual([
      'second',
      'first',
      'fourth',
    ]);
    expect(findEntries(entries, 'postgres').map(({ id }) => id)).toEqual(['first', 'second']);
  });

  it('finds a word without its accents, inside a longer word', () => {
    expect(findEntries(entries, 'MIGRACION plataformas').map(({ id }) => id)).toEqual(['third']);
    expect(findEntries(entries, 'plataform').map(({ id }) => id)).toEqual(['third']);
  });

  it('finds nothing for a search of small words only, and keeps to the limit', () => {
    expect(findEntries(entries, 'de la')).toEqual([]);
    expect(findEntries(entries, 'kafka fastify', 1).map(({ id }) => id)).toEqual(['second']);
  });
});
