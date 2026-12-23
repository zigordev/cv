import type {
  BetaMessage,
  BetaTextBlock,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import type { Corpus } from './corpus.ts';
import { refusalMarkers } from './prompt.ts';
import type { AnswerSource, Refusal } from './schemas.ts';

export type Reading =
  | {
      readonly outcome: 'answered';
      readonly answer: string;
      readonly sources: readonly AnswerSource[];
    }
  | { readonly outcome: 'refused'; readonly refusal: Refusal }
  | { readonly outcome: 'incomplete'; readonly stopReason: string };

const cutShort = new Set(['max_tokens', 'model_context_window_exceeded', 'pause_turn']);

const markers = Object.entries(refusalMarkers) as ReadonlyArray<readonly [Refusal, string]>;

const contactPatterns: readonly RegExp[] = [
  /[\w.+-]+@[\w-]+\.[a-z]{2,}/i,
  /\+\d{1,3}[\s.-]?\d(?:[\s.-]?\d){6,13}/,
  /(?<![\w.,/+-])[679]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}(?![\w/]|[.,]\d)/,
  /\b(?:linkedin\.com\/in|twitter\.com|x\.com|t\.me|wa\.me)\//i,
];

export function containsContactDetail(text: string): boolean {
  return contactPatterns.some((pattern) => pattern.test(text));
}

export function citedBlocks(blocks: readonly BetaTextBlock[], count: number): number[] {
  const cited: number[] = [];
  for (const block of blocks) {
    for (const citation of block.citations ?? []) {
      if (citation.type !== 'content_block_location' || citation.document_index !== 0) {
        continue;
      }
      for (let index = citation.start_block_index; index < citation.end_block_index; index += 1) {
        if (index >= 0 && index < count && !cited.includes(index)) {
          cited.push(index);
        }
      }
    }
  }
  return cited;
}

function uniqueSources(sources: readonly AnswerSource[]): AnswerSource[] {
  return sources.filter(
    (source, index) => sources.findIndex((other) => other.path === source.path) === index
  );
}

export function readAnswer(message: BetaMessage, cv: Corpus): Reading {
  const texts = message.content.filter((block): block is BetaTextBlock => block.type === 'text');
  const text = texts
    .map((block) => block.text)
    .join('')
    .trim();
  const stopReason = message.stop_reason ?? 'unknown';
  if (stopReason === 'refusal') {
    return { outcome: 'refused', refusal: 'off_topic' };
  }
  if (cutShort.has(stopReason)) {
    return { outcome: 'incomplete', stopReason };
  }
  const marker = markers.find(([, value]) => text.includes(value));
  if (marker !== undefined) {
    return { outcome: 'refused', refusal: marker[0] };
  }
  if (containsContactDetail(text)) {
    return { outcome: 'refused', refusal: 'contact' };
  }
  const cited = citedBlocks(texts, cv.blocks.length);
  const sources = uniqueSources(
    cited.flatMap((index) => {
      const block = cv.blocks[index];
      return block === undefined ? [] : [{ label: block.label, path: block.path }];
    })
  );
  if (text === '' || sources.length === 0) {
    return { outcome: 'refused', refusal: 'not_in_cv' };
  }
  return { outcome: 'answered', answer: text, sources };
}
