import type { BetaMessage } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { describe, expect, it } from 'vitest';
import { costOf, rateOf, spendOf } from './pricing.ts';

function messageWith(usage: Partial<BetaMessage['usage']>, model = 'claude-opus-5-6'): BetaMessage {
  return {
    model,
    usage: {
      input_tokens: 0,
      output_tokens: 0,
      cache_read_input_tokens: null,
      cache_creation_input_tokens: null,
      iterations: null,
      ...usage,
    },
  } as unknown as BetaMessage;
}

describe('rateOf', () => {
  it("takes Anthropic's prices per million tokens, for a model's own name or a dated one", () => {
    expect(rateOf('claude-opus-5-6')).toEqual({ input: 4, output: 20, cacheRead: 0.2 });
    expect(rateOf('claude-haiku-5-5')).toEqual({ input: 0.1, output: 0.5, cacheRead: 0.01 });
    expect(rateOf('claude-sonnet-5-6')).toEqual({ input: 2, output: 10, cacheRead: 0.1 });
    expect(rateOf('claude-fable-5-2')).toEqual({ input: 8, output: 40, cacheRead: 0.2 });
    expect(rateOf('claude-opus-5-20260601')).toEqual({ input: 5, output: 25, cacheRead: 0.5 });
  });

  it('counts a model it does not know at the highest price, so the budget errs on the safe side', () => {
    expect(rateOf('claude-something-new')).toEqual({ input: 10, output: 50, cacheRead: 1 });
  });
});

describe('costOf', () => {
  it("prices cache writes at 1.25 times the input, and cache reads at the model's own price", () => {
    expect(
      costOf('claude-opus-5-6', {
        input: 1_000_000,
        output: 1_000_000,
        cacheRead: 1_000_000,
        cacheWrite: 1_000_000,
      })
    ).toBeCloseTo(4 + 20 + 0.2 + 5, 10);
  });
});

describe('spendOf', () => {
  it('reads the totals when the answer reports no attempts', () => {
    expect(
      spendOf(
        messageWith({
          input_tokens: 20,
          output_tokens: 150,
          cache_read_input_tokens: 3000,
          cache_creation_input_tokens: null,
        })
      )
    ).toEqual({
      tokens: { input: 20, output: 150, cacheRead: 3000, cacheWrite: 0 },
      costUsd: (20 * 4 + 150 * 20 + 3000 * 0.2) / 1_000_000,
      fallback: false,
    });
  });

  it('adds every attempt at its own price, and says when a fallback model answered', () => {
    const spend = spendOf(
      messageWith({
        input_tokens: 40,
        output_tokens: 300,
        iterations: [
          {
            type: 'message',
            model: 'claude-opus-5-6',
            input_tokens: 20,
            output_tokens: 100,
            cache_read_input_tokens: 0,
            cache_creation_input_tokens: 3000,
            cache_creation: null,
          },
          {
            type: 'fallback_message',
            model: 'claude-opus-5-5',
            input_tokens: 20,
            output_tokens: 200,
            cache_read_input_tokens: 0,
            cache_creation_input_tokens: 0,
            cache_creation: null,
          },
          {
            type: 'compaction',
            input_tokens: 999,
            output_tokens: 999,
            cache_read_input_tokens: 0,
            cache_creation_input_tokens: 0,
            cache_creation: null,
          },
        ] as unknown as BetaMessage['usage']['iterations'],
      })
    );

    expect(spend.tokens).toEqual({ input: 40, output: 300, cacheRead: 0, cacheWrite: 3000 });
    expect(spend.costUsd).toBeCloseTo((20 * 4 + 100 * 20 + 3000 * 5 + 20 * 4 + 200 * 20) / 1e6, 12);
    expect(spend.fallback).toBe(true);
  });

  it("prices an attempt without a model at the answer's model", () => {
    const spend = spendOf(
      messageWith(
        {
          iterations: [
            {
              type: 'message',
              model: null,
              input_tokens: 1_000_000,
              output_tokens: 0,
              cache_read_input_tokens: 0,
              cache_creation_input_tokens: 0,
              cache_creation: null,
            },
          ] as unknown as BetaMessage['usage']['iterations'],
        },
        'claude-haiku-5-5'
      )
    );

    expect(spend).toEqual({
      tokens: { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0 },
      costUsd: 0.1,
      fallback: false,
    });
  });
});
