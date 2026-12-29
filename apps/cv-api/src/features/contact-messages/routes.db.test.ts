import type { EmailRequest } from '@zigordev/notifications-events';
import { createLogger } from '@zigordev/otel';
import { captureLogs, expectProblem, useApp } from '@zigordev/test/app';
import { useTestDatabase } from '@zigordev/test/postgres';
import { asc, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { buildApp } from '../../app.ts';
import { readConfig } from '../../config.ts';
import { eventsOutbox } from '../../db/schema.ts';

const inbox = 'owner@example.com';
const database = useTestDatabase();
const logs = captureLogs();
const server = useApp(() =>
  buildApp({
    config: readConfig({
      OTEL_SERVICE_NAME: 'cv-api',
      DATABASE_URL: database.url,
      CONTACT_INBOX: inbox,
    }),
    logger: createLogger({ service: 'cv-api', destination: logs }),
  })
);

const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const words = {
  name: 'Ane Etxeberria',
  email: 'ane@example.org',
  message: 'Kaixo!\nI read your CV, and I would like to talk about a role.',
  language: 'es',
};

let visitors = 0;

function aVisitor(): Record<string, string> {
  visitors += 1;
  return { 'cf-connecting-ip': `203.0.113.${visitors}` };
}

function send(payload: Record<string, unknown>, headers: Record<string, string> = aVisitor()) {
  return server.app.inject({
    method: 'POST',
    url: '/api/v1/contact-messages',
    headers,
    payload,
  });
}

interface Queued {
  readonly topic: string;
  readonly key: string;
  readonly value: { readonly id: string; readonly type: string; readonly data: EmailRequest };
}

async function queued(): Promise<Queued[]> {
  const rows = await server.app.db
    .select({ topic: eventsOutbox.topic, key: eventsOutbox.key, value: eventsOutbox.value })
    .from(eventsOutbox)
    .orderBy(asc(eventsOutbox.id));
  return rows as Queued[];
}

async function sentEmail(payload: Record<string, unknown>): Promise<EmailRequest> {
  const response = await send(payload);
  expect(response.statusCode).toBe(202);
  const [row] = await queued();
  return row?.value.data as EmailRequest;
}

function written(): string {
  return JSON.stringify(logs.lines);
}

beforeEach(async () => {
  await server.app.db.execute(sql`DELETE FROM events_outbox`);
  logs.clear();
});

describe('POST /api/v1/contact-messages', () => {
  it("queues an email to the owner's inbox, which answers go back from, and answers 202 with its id", async () => {
    const response = await send(words);

    expect(response.statusCode).toBe(202);
    const { requestId } = response.json() as { requestId: string };
    expect(requestId).toMatch(requestIdPattern);
    const rows = await queued();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      topic: 'notifications.requests.cv-api',
      key: requestId,
      value: { id: requestId, type: 'email.requested' },
    });
    const email = rows[0]?.value.data;
    expect(email).toMatchObject({
      to: { email: inbox },
      replyTo: { email: words.email, name: words.name },
      subject: `New message from your CV (${requestId.slice(0, 8)})`,
      tags: { template: 'contact-message', locale: 'en' },
    });
    expect(email).not.toHaveProperty('from');
    expect(email?.text).toContain('Ane Etxeberria wrote to you through your CV');
    expect(email?.text).toContain(words.message);
    expect(email?.text).toContain(
      'Ane Etxeberria wrote from the Spanish page. Reply to this email to answer: the reply goes to ane@example.org.'
    );
    expect(email?.html).toContain(
      '<div style="white-space:pre-wrap"><p style="font-size:15px;line-height:1.5;margin:0 0 16px;color:#1f282a;margin-top:0;margin-right:0;margin-bottom:16px;margin-left:0">Kaixo!\nI read your CV'
    );
  });

  it('names the language of the page the visitor wrote from', async () => {
    const english = await sentEmail({ ...words, language: 'en' });
    expect(english.text).toContain('wrote from the English page.');
    await server.app.db.execute(sql`DELETE FROM events_outbox`);
    const spanish = await sentEmail({ ...words, language: 'es' });
    expect(spanish.text).toContain('wrote from the Spanish page.');
  });

  it('trims the words, keeps them as written in the text, and escapes them in the HTML', async () => {
    const email = await sentEmail({
      ...words,
      name: '  Ane <b>Etxeberria</b>  ',
      message: '  <a href="https://example.org">Kaixo</a>\n\n\tAgur  ',
    });

    expect(email.replyTo).toEqual({ email: words.email, name: 'Ane <b>Etxeberria</b>' });
    expect(email.text).toContain('<a href="https://example.org">Kaixo</a>\n\n\tAgur');
    expect(email.html).toContain('Ane &lt;b&gt;Etxeberria&lt;/b&gt; wrote to you through your CV');
    expect(email.html).toContain(
      '&lt;a href=&quot;https://example.org&quot;&gt;Kaixo&lt;/a&gt;\n\n\tAgur'
    );
    expect(email.html).not.toContain('<b>Etxeberria');
  });

  it('gives every message its own reference, so the inbox keeps each in a conversation of its own', async () => {
    const first = await send(words);
    const second = await send(words);

    const subjects = (await queued()).map((row) => row.value.data.subject);
    expect(subjects).toEqual([
      `New message from your CV (${(first.json() as { requestId: string }).requestId.slice(0, 8)})`,
      `New message from your CV (${(second.json() as { requestId: string }).requestId.slice(0, 8)})`,
    ]);
    expect(subjects[0]).not.toBe(subjects[1]);
  });

  it('answers 202 as if it sent, and queues nothing, when the hidden field is filled', async () => {
    const response = await send({ ...words, website: 'https://spam.example' });

    expect(response.statusCode).toBe(202);
    const { requestId } = response.json() as { requestId: string };
    expect(requestId).toMatch(requestIdPattern);
    expect(await queued()).toEqual([]);
    expect(logs.find('contact.message_trapped')).toEqual([expect.objectContaining({ requestId })]);
    expect(logs.find('email.requested')).toEqual([]);
  });

  it('takes a hidden field that is empty or blank as a person who left it alone', async () => {
    expect((await send({ ...words, website: '' })).statusCode).toBe(202);
    expect((await send({ ...words, website: '   ' })).statusCode).toBe(202);
    expect(await queued()).toHaveLength(2);
  });

  it('refuses with 400 a request whose fields are missing, wrong or unknown, naming each one', async () => {
    const response = await send({
      name: '   ',
      email: 'not an address',
      message: '',
      language: 'fr',
      phone: '600000000',
    });

    const problem = expectProblem(response, { status: 400, code: 'request.invalid' });
    const errors = (problem.params as { errors: { pointer: string }[] }).errors;
    expect(errors.map((error) => error.pointer).sort()).toEqual([
      '/email',
      '/language',
      '/message',
      '/name',
      '/phone',
    ]);
    expect(await queued()).toEqual([]);
  });

  it('refuses a name with a line break, which could add a header to the email, and control characters in the message', async () => {
    const name = await send({ ...words, name: 'Ane\nBcc: someone@example.org' });
    const message = await send({ ...words, message: 'Kaixo\u0000' });

    const nameProblem = expectProblem(name, { status: 400, code: 'request.invalid' });
    expect(nameProblem.params).toMatchObject({ errors: [{ pointer: '/name' }] });
    const messageProblem = expectProblem(message, { status: 400, code: 'request.invalid' });
    expect(messageProblem.params).toMatchObject({ errors: [{ pointer: '/message' }] });
    expect((await send({ ...words, message: 'Kaixo,\r\n\tAgur' })).statusCode).toBe(202);
  });

  it('takes a name of 200 characters, an address of 254 and a message of 5,000, and refuses one more of each', async () => {
    const longest = {
      name: 'a'.repeat(200),
      email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.eus`,
      message: 'm'.repeat(5000),
    };
    expect(longest.email).toHaveLength(254);
    expect((await send({ ...words, ...longest })).statusCode).toBe(202);

    const response = await send({
      ...words,
      name: 'a'.repeat(201),
      email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(58)}.eus`,
      message: 'm'.repeat(5001),
    });
    const problem = expectProblem(response, { status: 400, code: 'request.invalid' });
    const errors = (problem.params as { errors: { pointer: string }[] }).errors;
    expect(errors.map((error) => error.pointer).sort()).toEqual(['/email', '/message', '/name']);
  });

  it('lets a visitor send five messages an hour, and answers 429 to the sixth, while others still send', async () => {
    const visitor = aVisitor();
    for (let sent = 0; sent < 5; sent += 1) {
      expect((await send(words, visitor)).statusCode).toBe(202);
    }

    const sixth = await send(words, visitor);

    const problem = expectProblem(sixth, { status: 429, code: 'request.rate_limited' });
    expect(problem.params).toMatchObject({ limit: 5 });
    expect(Number(sixth.headers['retry-after'])).toBeGreaterThan(3500);
    expect((await send(words)).statusCode).toBe(202);
    expect(await queued()).toHaveLength(6);
  });

  it("logs the request's id, and never the visitor's name, address or words", async () => {
    const response = await send(words);

    const { requestId } = response.json() as { requestId: string };
    expect(logs.find('email.requested')).toEqual([
      expect.objectContaining({ requestId, template: 'contact-message' }),
    ]);
    for (const word of [words.name, words.email, 'Kaixo']) {
      expect(written()).not.toContain(word);
    }
  });

  it("answers 500 when the outbox refuses the email, and keeps the visitor's words out of the log", async () => {
    await server.app.db.execute(sql`ALTER TABLE events_outbox RENAME TO events_outbox_away`);
    onTestFinished(async () => {
      await server.app.db.execute(sql`ALTER TABLE events_outbox_away RENAME TO events_outbox`);
    });

    const response = await send(words);

    expectProblem(response, { status: 500, code: 'server.error' });
    expect(logs.find('request.failed')).toEqual([
      expect.objectContaining({
        error: expect.objectContaining({
          message: 'The outbox refused a contact message: 42P01',
        }),
      }),
    ]);
    for (const word of [words.name, words.email, 'Kaixo']) {
      expect(written()).not.toContain(word);
    }
  });
});
