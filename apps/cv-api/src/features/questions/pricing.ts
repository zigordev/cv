import type { BetaMessage } from '@anthropic-ai/sdk/resources/beta/messages/messages';

export interface Tokens {
  readonly input: number;
  readonly output: number;
  readonly cacheRead: number;
  readonly cacheWrite: number;
}

export interface Spend {
  readonly tokens: Tokens;
  readonly costUsd: number;
  readonly fallback: boolean;
}

interface Rate {
  readonly input: number;
  readonly output: number;
  readonly cacheRead: number;
}

const rates: ReadonlyArray<readonly [string, Rate]> = [
  ['claude-fable-5-2', { input: 8, output: 40, cacheRead: 0.2 }],
  ['claude-opus-5-6', { input: 4, output: 20, cacheRead: 0.2 }],
  ['claude-opus-5-5', { input: 4, output: 20, cacheRead: 0.2 }],
  ['claude-opus-5', { input: 5, output: 25, cacheRead: 0.5 }],
  ['claude-opus-4-8', { input: 5, output: 25, cacheRead: 0.5 }],
  ['claude-sonnet-5-6', { input: 2, output: 10, cacheRead: 0.1 }],
  ['claude-sonnet-5-5', { input: 2, output: 10, cacheRead: 0.1 }],
  ['claude-sonnet-5', { input: 2, output: 10, cacheRead: 0.2 }],
  ['claude-haiku-5-5', { input: 0.1, output: 0.5, cacheRead: 0.01 }],
];

const unknownModel: Rate = { input: 10, output: 50, cacheRead: 1 };

const cacheWriteFactor = 1.25;

export const noTokens: Tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

export function rateOf(model: string): Rate {
  const found =
    rates.find(([id]) => id === model) ?? rates.find(([id]) => model.startsWith(`${id}-`));
  return found === undefined ? unknownModel : found[1];
}

export function costOf(model: string, tokens: Tokens): number {
  const rate = rateOf(model);
  const input =
    tokens.input * rate.input +
    tokens.cacheWrite * rate.input * cacheWriteFactor +
    tokens.cacheRead * rate.cacheRead;
  return (input + tokens.output * rate.output) / 1_000_000;
}

function sum(first: Tokens, second: Tokens): Tokens {
  return {
    input: first.input + second.input,
    output: first.output + second.output,
    cacheRead: first.cacheRead + second.cacheRead,
    cacheWrite: first.cacheWrite + second.cacheWrite,
  };
}

export function spendOf(message: BetaMessage): Spend {
  const attempts = (message.usage.iterations ?? []).flatMap((entry) =>
    entry.type === 'message' || entry.type === 'fallback_message' ? [entry] : []
  );
  if (attempts.length === 0) {
    const tokens: Tokens = {
      input: message.usage.input_tokens,
      output: message.usage.output_tokens,
      cacheRead: message.usage.cache_read_input_tokens ?? 0,
      cacheWrite: message.usage.cache_creation_input_tokens ?? 0,
    };
    return { tokens, costUsd: costOf(message.model, tokens), fallback: false };
  }
  let tokens = noTokens;
  let costUsd = 0;
  for (const attempt of attempts) {
    const used: Tokens = {
      input: attempt.input_tokens,
      output: attempt.output_tokens,
      cacheRead: attempt.cache_read_input_tokens,
      cacheWrite: attempt.cache_creation_input_tokens,
    };
    tokens = sum(tokens, used);
    costUsd += costOf(attempt.model ?? message.model, used);
  }
  return {
    tokens,
    costUsd,
    fallback: attempts.some((entry) => entry.type === 'fallback_message'),
  };
}
