import Anthropic from '@anthropic-ai/sdk';
import type { AskClaude } from './service.ts';

export const claudeTimeoutMs = 20_000;

export function claudeOf(apiKey: string | undefined): AskClaude | undefined {
  if (apiKey === undefined) {
    return undefined;
  }
  const client = new Anthropic({
    apiKey,
    timeout: claudeTimeoutMs,
    maxRetries: 1,
    openTelemetry: { traces: { contentMode: 'metadata_only' } },
  });
  return (request) => client.beta.messages.create(request);
}
