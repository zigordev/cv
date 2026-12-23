import type { BetaRequestDocumentBlock } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { corpus } from '../../generated/corpus.ts';
import type { PageLanguage } from '../contact-messages/schemas.ts';
import type { AnswerSource } from './schemas.ts';

export interface CorpusBlock extends AnswerSource {
  readonly text: string;
}

export interface Corpus {
  readonly title: string;
  readonly context: string;
  readonly blocks: readonly CorpusBlock[];
}

const corpora: Readonly<Record<PageLanguage, Corpus>> = corpus;

export function corpusIn(language: PageLanguage): Corpus {
  return corpora[language];
}

export function documentOf(cv: Corpus): BetaRequestDocumentBlock {
  return {
    type: 'document',
    source: {
      type: 'content',
      content: cv.blocks.map((block) => ({ type: 'text', text: block.text })),
    },
    title: cv.title,
    context: cv.context,
    citations: { enabled: true },
    cache_control: { type: 'ephemeral' },
  };
}
