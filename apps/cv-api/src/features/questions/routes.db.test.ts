import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import type {
  BetaMessage,
  BetaTextCitation,
  MessageCreateParamsNonStreaming,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { createLogger } from '@zigordev/otel';
import { captureLogs, expectProblem, useApp } from '@zigordev/test/app';
import { useTestDatabase } from '@zigordev/test/postgres';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../../app.ts';
import { readConfig } from '../../config.ts';
import { askSpending } from '../../db/schema.ts';
import { questionLimits } from './routes.ts';

const database = useTestDatabase();
const logs = captureLogs();
const sent: MessageCreateParamsNonStreaming[] = [];
let reply: () => Promise<BetaMessage>;
let clock = new Date('2026-12-23T10:00:00Z');

function flagsFile(on: boolean): string {
  const file = join(mkdtempSync(join(tmpdir(), 'cv-api-flags-')), 'flags.json');
  writeFileSync(
    file,
    JSON.stringify({
      flags: {
        'cv-ask': {
          state: 'ENABLED',
          variants: { on: true, off: false },
          defaultVariant: on ? 'on' : 'off',
          metadata: { removeBy: '2027-03-31' },
        },
      },
    })
  );
  return file;
}

function appWith(service: string, env: Record<string, string>, withClaude: boolean) {
  return useApp(() =>
    buildApp({
      config: readConfig({
        OTEL_SERVICE_NAME: service,
        DATABASE_URL: database.url,
        CONTACT_INBOX: 'owner@example.com',
        ...env,
      }),
      logger: createLogger({ service, destination: logs }),
      ...(withClaude
        ? {
            claude: async (request: MessageCreateParamsNonStreaming) => {
              sent.push(request);
              return reply();
            },
          }
        : {}),
      now: () => clock,
    })
  );
}

const on = appWith('cv-api', { FLAGS_FILE: flagsFile(true) }, true);
const off = appWith('cv-api-off', { FLAGS_FILE: flagsFile(false) }, true);
const keyless = appWith(
  'cv-api-keyless',
  { FLAGS_FILE: flagsFile(true), ANTHROPIC_API_KEY: '' },
  false
);

let visitors = 0;

function aVisitor(): Record<string, string> {
  visitors += 1;
  return { 'cf-connecting-ip': `198.51.100.${visitors}` };
}

function cite(block: number): BetaTextCitation {
  return {
    type: 'content_block_location',
    cited_text: 'cited',
    document_index: 0,
    document_title: 'Zigor López · CV',
    start_block_index: block,
    end_block_index: block + 1,
    file_id: null,
  };
}

function answer(
  parts: ReadonlyArray<readonly [string, number?]>,
  stopReason: BetaMessage['stop_reason'] = 'end_turn'
): Promise<BetaMessage> {
  return Promise.resolve({
    id: 'msg_test',
    type: 'message',
    role: 'assistant',
    model: 'claude-sonnet-5-6',
    stop_reason: stopReason,
    stop_sequence: null,
    stop_details: null,
    container: null,
    context_management: null,
    content: parts.map(([text, block]) => ({
      type: 'text',
      text,
      citations: block === undefined ? null : [cite(block)],
    })),
    usage: {
      input_tokens: 25,
      output_tokens: 120,
      cache_read_input_tokens: 3400,
      cache_creation_input_tokens: 0,
      iterations: null,
    },
  } as unknown as BetaMessage);
}

function ask(
  payload: Record<string, unknown>,
  app = on.app,
  headers: Record<string, string> = aVisitor()
) {
  return app.inject({ method: 'POST', url: '/api/v1/questions', headers, payload });
}

async function spending() {
  return on.app.db
    .select({
      month: askSpending.month,
      questions: askSpending.questions,
      costUsd: askSpending.costUsd,
      inputTokens: askSpending.inputTokens,
      outputTokens: askSpending.outputTokens,
      cacheReadTokens: askSpending.cacheReadTokens,
      cacheWriteTokens: askSpending.cacheWriteTokens,
    })
    .from(askSpending)
    .orderBy(askSpending.month);
}

const answerCost = (25 * 2 + 120 * 10 + 3400 * 0.1) / 1_000_000;

beforeEach(async () => {
  await on.app.db.execute(sql`DELETE FROM ask_spending`);
  sent.length = 0;
  logs.clear();
  clock = new Date('2026-12-23T10:00:00Z');
  reply = () =>
    answer([
      ['Zigor works at DEHN digital solutions', 1],
      [', where he moved a platform to NestJS.', 1],
    ]);
});

describe('POST /api/v1/questions', () => {
  it('answers from the CV with the parts it cites, and counts what the answer cost', async () => {
    const response = await ask({ question: '  Where does Zigor work?  ', language: 'en' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      outcome: 'answered',
      answer: 'Zigor works at DEHN digital solutions, where he moved a platform to NestJS.',
      sources: [{ label: 'Experience · DEHN digital solutions GmbH', path: '/#experience-dehn' }],
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.model).toBe('claude-sonnet-5-6');
    expect(sent[0]?.messages[0]?.content).toEqual([
      expect.objectContaining({ type: 'document', title: 'Zigor López · CV' }),
      { type: 'text', text: 'Where does Zigor work?' },
    ]);
    const rows = await spending();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      month: '2026-12',
      questions: 1,
      inputTokens: 25,
      outputTokens: 120,
      cacheReadTokens: 3400,
      cacheWriteTokens: 0,
    });
    expect(rows[0]?.costUsd).toBeCloseTo(answerCost, 6);
  });

  it('answers from the CV in the language of the page it was asked on', async () => {
    reply = () => answer([['Zigorrek DEHNen egiten du lan.', 1]]);

    const response = await ask({ question: 'Non egiten du lan Zigorrek?', language: 'eu' });

    expect(response.json()).toMatchObject({
      sources: [{ path: '/eu#experience-dehn' }],
    });
    expect(sent[0]?.messages[0]?.content).toEqual([
      expect.objectContaining({ context: expect.stringContaining('Basque') }),
      { type: 'text', text: 'Non egiten du lan Zigorrek?' },
    ]);
  });

  it('adds each answer to the month it was asked in', async () => {
    await ask({ question: 'Where does Zigor work?', language: 'en' });
    await ask({ question: 'What did he build?', language: 'en' });
    clock = new Date('2027-01-01T00:00:01Z');
    await ask({ question: 'Which languages?', language: 'en' });

    const rows = await spending();
    expect(rows.map((row) => [row.month, row.questions])).toEqual([
      ['2026-12', 2],
      ['2027-01', 1],
    ]);
    expect(rows[0]?.costUsd).toBeCloseTo(answerCost * 2, 6);
  });

  it('logs what came of it, its tokens and its cost, and never the question or the answer', async () => {
    await ask({ question: 'Does Zigor know the word bananarama?', language: 'en' });

    expect(logs.find('question.answered')).toEqual([
      expect.objectContaining({
        level: 'info',
        outcome: 'answered',
        language: 'en',
        model: 'claude-sonnet-5-6',
        fallback: false,
        citations: 1,
        inputTokens: 25,
        outputTokens: 120,
        cacheReadTokens: 3400,
        cacheWriteTokens: 0,
        costUsd: Math.round(answerCost * 1e6) / 1e6,
        monthUsd: Math.round(answerCost * 1e6) / 1e6,
        budgetUsd: 5,
      }),
    ]);
    const written = JSON.stringify(logs.lines);
    expect(written).not.toContain('bananarama');
    expect(written).not.toContain('moved a platform');
  });

  it.each([
    ['[[NOT_IN_CV]]', 'not_in_cv'],
    ['[[CONTACT]]', 'contact'],
    ['[[SPECULATION]]', 'speculation'],
    ['[[OFF_TOPIC]]', 'off_topic'],
  ] as const)(
    'says why it will not answer when Claude replies %s, and still counts the cost',
    async (marker, refusal) => {
      reply = () => answer([[marker]]);

      const response = await ask({ question: 'What is his salary?', language: 'en' });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ outcome: 'refused', refusal });
      expect(logs.find('question.refused')).toEqual([
        expect.objectContaining({ outcome: 'refused', refusal }),
      ]);
      expect((await spending())[0]?.questions).toBe(1);
    }
  );

  it('answers 502 when the answer was cut short, and counts its cost', async () => {
    reply = () => answer([['Zigor', 1]], 'max_tokens');

    const response = await ask({ question: 'Tell me everything.', language: 'en' });

    expectProblem(response, { status: 502, code: 'question.incomplete' });
    expect(logs.find('question.incomplete')).toEqual([
      expect.objectContaining({ stopReason: 'max_tokens', costUsd: expect.any(Number) }),
    ]);
    expect((await spending())[0]?.questions).toBe(1);
  });

  it('answers 502 when Claude fails, warns with the kind of failure, and counts nothing', async () => {
    reply = () =>
      Promise.reject(new Anthropic.RateLimitError(429, undefined, 'Rate limited', new Headers()));

    const response = await ask({ question: 'Where does Zigor work?', language: 'en' });

    const problem = expectProblem(response, { status: 502, code: 'question.upstream_failed' });
    expect(problem.detail).toBe('Claude could not answer just now. Try again in a minute.');
    expect(logs.find('question.failed')).toEqual([
      expect.objectContaining({ level: 'warn', failure: 'RateLimitError', status: 429 }),
    ]);
    expect(await spending()).toEqual([]);
  });

  it('logs an error that a person should look at when Anthropic refuses the key', async () => {
    reply = () =>
      Promise.reject(
        new Anthropic.AuthenticationError(401, undefined, 'invalid x-api-key', new Headers())
      );

    await ask({ question: 'Where does Zigor work?', language: 'en' });
    reply = () => Promise.reject(new Anthropic.APIConnectionTimeoutError());
    await ask({ question: 'Where does Zigor work?', language: 'en' });

    const [refused, timedOut] = logs.find('question.failed');
    expect(refused).toMatchObject({ level: 'error', failure: 'AuthenticationError', status: 401 });
    expect(timedOut).toMatchObject({ level: 'warn', failure: 'APIConnectionTimeoutError' });
    expect(timedOut).not.toHaveProperty('status');
  });

  it("answers 429 once the month's budget is spent, until the first of next month, without asking Claude", async () => {
    await on.app.db.insert(askSpending).values([
      { month: '2026-11', questions: 70, costUsd: 5 },
      { month: '2026-12', questions: 71, costUsd: 5.000001 },
    ]);

    const response = await ask({ question: 'Where does Zigor work?', language: 'en' });

    const problem = expectProblem(response, { status: 429, code: 'question.budget_spent' });
    expect(problem.params).toEqual({ resumesOn: '2027-01-01' });
    expect(response.headers['retry-after']).toBe(String(9 * 24 * 3600 - 10 * 3600));
    expect(sent).toEqual([]);
    expect(logs.find('question.budget_spent')).toEqual([
      expect.objectContaining({ monthUsd: 5.000001, budgetUsd: 5 }),
    ]);

    clock = new Date('2027-01-01T00:00:00Z');
    expect((await ask({ question: 'And now?', language: 'en' })).statusCode).toBe(200);
  });

  it('lets each visitor ask six questions an hour', async () => {
    const visitor = aVisitor();
    const answers = [];
    for (let question = 0; question < 7; question += 1) {
      answers.push(
        await ask({ question: `Question ${question}?`, language: 'en' }, on.app, visitor)
      );
    }

    expect(answers.slice(0, 6).map((response) => response.statusCode)).toEqual([
      200, 200, 200, 200, 200, 200,
    ]);
    expectProblem(answers[6] as (typeof answers)[number], {
      status: 429,
      code: 'request.rate_limited',
    });
    expect(sent).toHaveLength(6);
    expect((await ask({ question: 'Another visitor?', language: 'en' })).statusCode).toBe(200);
    expect(questionLimits).toEqual({
      hourly: { max: 6, windowMs: 3_600_000 },
      daily: { max: 15, windowMs: 86_400_000 },
    });
  });

  it('refuses with 400 a question that is empty, too long or has control characters, naming each field', async () => {
    const empty = await ask({ question: '   ', language: 'fr' });
    const long = await ask({ question: 'a'.repeat(501), language: 'en' });
    const control = await ask({ question: 'Where\u0007?', language: 'en' });
    const unknown = await ask({ question: 'Where?', language: 'en', model: 'claude-fable-5-2' });

    const problem = expectProblem(empty, { status: 400, code: 'request.invalid' });
    const errors = (problem.params as { errors: { pointer: string }[] }).errors;
    expect(errors.map((error) => error.pointer).sort()).toEqual(['/language', '/question']);
    expect(expectProblem(long, { status: 400, code: 'request.invalid' }).params).toMatchObject({
      errors: [{ pointer: '/question' }],
    });
    expectProblem(control, { status: 400, code: 'request.invalid' });
    expectProblem(unknown, { status: 400, code: 'request.invalid' });
    expect(sent).toEqual([]);
  });

  it('refuses a body larger than 4 KB', async () => {
    const response = await on.app.inject({
      method: 'POST',
      url: '/api/v1/questions',
      headers: { ...aVisitor(), 'content-type': 'application/json' },
      payload: JSON.stringify({ question: 'Where?', language: 'en', padding: 'x'.repeat(5000) }),
    });

    expect(response.statusCode).toBe(413);
    expect(sent).toEqual([]);
  });

  it('answers 503 while the flag cv-ask is off, without asking Claude or logging', async () => {
    const response = await ask({ question: 'Where does Zigor work?', language: 'en' }, off.app);

    expectProblem(response, { status: 503, code: 'question.unavailable' });
    expect(sent).toEqual([]);
    expect(logs.events().filter((event) => event.startsWith('question.'))).toEqual([]);
  });

  it('answers 503 without a key, even with the flag on', async () => {
    const response = await ask({ question: 'Where does Zigor work?', language: 'en' }, keyless.app);

    expectProblem(response, { status: 503, code: 'question.unavailable' });
    expect(sent).toEqual([]);
  });
});
