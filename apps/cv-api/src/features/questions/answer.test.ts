import type {
  BetaMessage,
  BetaTextCitation,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { describe, expect, it } from 'vitest';
import { citedBlocks, containsContactDetail, readAnswer } from './answer.ts';
import { corpusIn } from './corpus.ts';

const cv = corpusIn('en');

function cite(start: number, end = start + 1, document = 0): BetaTextCitation {
  return {
    type: 'content_block_location',
    cited_text: 'cited',
    document_index: document,
    document_title: 'Zigor López · CV',
    start_block_index: start,
    end_block_index: end,
    file_id: null,
  };
}

function messageOf(
  parts: ReadonlyArray<readonly [string, ReadonlyArray<BetaTextCitation>?]>,
  stopReason: BetaMessage['stop_reason'] = 'end_turn'
): BetaMessage {
  return {
    model: 'claude-opus-5-6',
    stop_reason: stopReason,
    content: [
      { type: 'thinking', thinking: '', signature: 'signed' },
      ...parts.map(([text, citations]) => ({
        type: 'text' as const,
        text,
        citations: citations === undefined ? null : [...citations],
      })),
    ],
  } as unknown as BetaMessage;
}

describe('readAnswer', () => {
  it('answers with the text and the parts of the CV it cites, each once and in order', () => {
    const reading = readAnswer(
      messageOf([
        ['Zigor works at DEHN', [cite(1)]],
        [', where he moved a platform to NestJS', [cite(1), cite(6)]],
        ['.', undefined],
      ]),
      cv
    );

    expect(reading).toEqual({
      outcome: 'answered',
      answer: 'Zigor works at DEHN, where he moved a platform to NestJS.',
      sources: [
        { label: 'Experience · DEHN digital solutions GmbH', path: '/#experience-dehn' },
        { label: 'Projects · The zigordev platform', path: '/projects/platform' },
      ],
    });
  });

  it.each([
    ['[[NOT_IN_CV]]', 'not_in_cv'],
    ['[[CONTACT]]', 'contact'],
    ['[[SPECULATION]]', 'speculation'],
    ['[[OFF_TOPIC]]', 'off_topic'],
  ] as const)('refuses when Claude replies with %s', (marker, refusal) => {
    expect(readAnswer(messageOf([[marker, undefined]]), cv)).toEqual({
      outcome: 'refused',
      refusal,
    });
  });

  it("refuses as off topic when Anthropic's safeguards decline the question", () => {
    expect(readAnswer(messageOf([], 'refusal'), cv)).toEqual({
      outcome: 'refused',
      refusal: 'off_topic',
    });
  });

  it.each(['max_tokens', 'model_context_window_exceeded', 'pause_turn'] as const)(
    'calls an answer that stopped for %s incomplete',
    (stopReason) => {
      expect(readAnswer(messageOf([['Zigor', [cite(0)]]], stopReason), cv)).toEqual({
        outcome: 'incomplete',
        stopReason,
      });
    }
  );

  it('refuses an answer that holds a contact detail, even with citations', () => {
    expect(
      readAnswer(messageOf([['Write to zigor@example.com for more.', [cite(0)]]]), cv)
    ).toEqual({ outcome: 'refused', refusal: 'contact' });
  });

  it('refuses an answer that cites nothing, or nothing in the CV, as not in the CV', () => {
    expect(readAnswer(messageOf([['Zigor likes chess.', undefined]]), cv)).toEqual({
      outcome: 'refused',
      refusal: 'not_in_cv',
    });
    expect(readAnswer(messageOf([['Zigor likes chess.', [cite(0, 1, 1)]]]), cv)).toEqual({
      outcome: 'refused',
      refusal: 'not_in_cv',
    });
    expect(readAnswer(messageOf([['', [cite(0)]]]), cv)).toEqual({
      outcome: 'refused',
      refusal: 'not_in_cv',
    });
  });

  it('reads a missing stop reason as a finished answer', () => {
    const languages = cv.blocks.length - 1;
    expect(
      readAnswer(messageOf([['Zigor speaks Basque.', [cite(languages)]]], null), cv)
    ).toMatchObject({
      outcome: 'answered',
      sources: [{ label: 'Languages', path: '/#languages' }],
    });
  });
});

describe('citedBlocks', () => {
  it('takes every block of a range, once, and skips ranges outside the CV or other citations', () => {
    const blocks = [
      {
        type: 'text' as const,
        text: 'a',
        citations: [
          cite(2, 4),
          cite(3),
          cite(-1, 0),
          cite(40, 41),
          {
            type: 'char_location' as const,
            cited_text: 'x',
            document_index: 0,
            document_title: null,
            start_char_index: 0,
            end_char_index: 1,
            file_id: null,
          },
        ],
      },
    ];

    expect(citedBlocks(blocks, 17)).toEqual([2, 3]);
  });
});

describe('containsContactDetail', () => {
  it.each([
    'ane@example.org',
    '+34 600 123 456',
    '+44 20 7946 0958',
    '612 345 678',
    'linkedin.com/in/someone',
    'https://x.com/someone',
    't.me/someone',
    'wa.me/34600123456',
  ])('finds %s', (text) => {
    expect(containsContactDetail(`You can reach him at ${text} today.`)).toBe(true);
  });

  it.each([
    'Zigor worked there from 2017 to 2022.',
    'The platform costs about $37 a month.',
    'It rebuilt in 7 min 25 s on 2026-12-09.',
    'Version 1.100.0 of toolkit, 600 tests.',
  ])('leaves %s alone', (text) => {
    expect(containsContactDetail(text)).toBe(false);
  });
});
