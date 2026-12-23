import { once } from 'node:events';
import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { claudeOf } from './claude.ts';
import { fallbackBeta, maxTokens, requestFor } from './service.ts';

interface Received {
  readonly method: string | undefined;
  readonly url: string | undefined;
  readonly headers: IncomingHttpHeaders;
  readonly body: Record<string, unknown>;
}

const received: Received[] = [];

const reply = {
  id: 'msg_test',
  type: 'message',
  role: 'assistant',
  model: 'claude-opus-5-6',
  content: [{ type: 'text', text: '[[OFF_TOPIC]]', citations: null }],
  stop_reason: 'end_turn',
  stop_sequence: null,
  usage: { input_tokens: 1, output_tokens: 1 },
};

const anthropic = createServer((request, response) => {
  const chunks: Buffer[] = [];
  request.on('data', (chunk: Buffer) => chunks.push(chunk));
  request.on('end', () => {
    received.push({
      method: request.method,
      url: request.url,
      headers: request.headers,
      body: JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>,
    });
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify(reply));
  });
});

beforeAll(async () => {
  anthropic.listen(0, '127.0.0.1');
  await once(anthropic, 'listening');
  const { port } = anthropic.address() as AddressInfo;
  vi.stubEnv('ANTHROPIC_BASE_URL', `http://127.0.0.1:${port}`);
});

afterAll(async () => {
  vi.unstubAllEnvs();
  anthropic.close();
  await once(anthropic, 'close');
});

describe('claudeOf', () => {
  it('makes no client without a key, so Ask stays off', () => {
    expect(claudeOf(undefined)).toBeUndefined();
  });

  it("sends the request to Anthropic's messages with the key, and the fallback's beta as a header", async () => {
    const claude = claudeOf('sk-ant-test-only');

    const message = await claude?.(
      requestFor(
        { question: 'Where?', language: 'en' },
        { model: 'claude-opus-5-6', effort: 'low' }
      )
    );

    expect(message).toMatchObject({ id: 'msg_test', stop_reason: 'end_turn' });
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ method: 'POST', url: '/v1/messages' });
    expect(received[0]?.headers.authorization).toBe('Bearer sk-ant-test-only');
    expect(received[0]?.headers['anthropic-version']).toBe('2026-10-21');
    expect(received[0]?.headers['anthropic-beta']).toBe(fallbackBeta);
    expect(received[0]?.body).toMatchObject({
      model: 'claude-opus-5-6',
      max_tokens: maxTokens,
      fallbacks: 'default',
      output_config: { effort: 'low' },
    });
    expect(received[0]?.body).not.toHaveProperty('betas');
  });
});
