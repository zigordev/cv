import { writeFileSync } from 'node:fs';
import { corpusModule } from '../src/corpus/corpus.ts';

writeFileSync(new URL('../../cv-api/src/generated/corpus.ts', import.meta.url), corpusModule());
