import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../../../test/render.tsx';
import { textsIn } from '../../../../test/texts.ts';
import type { Locale } from '../../../i18n/locales.ts';
import { WayBack } from '../way-back.tsx';
import { ContactForm } from './contact-form.client.tsx';

const rum = vi.hoisted(() => ({ recordInteraction: vi.fn() }));

vi.mock('@zigordev/rum', () => rum);

interface Sent {
  readonly url: string;
  readonly method: string;
  readonly body: unknown;
}

function answering(answer: () => Promise<Response>): Sent[] {
  const sent: Sent[] = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    sent.push({ url: request.url, method: request.method, body: await request.clone().json() });
    return answer();
  });
  return sent;
}

function status(code: number, body: unknown = {}): () => Promise<Response> {
  return async () =>
    new Response(JSON.stringify(body), {
      status: code,
      headers: { 'content-type': 'application/json' },
    });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  rum.recordInteraction.mockClear();
});

async function open(locale: Locale): Promise<void> {
  const t = textsIn(locale);
  const title = t('cv.contact.title');
  await render(
    <ContactForm
      title={title}
      crumbs={<WayBack label={t('app.breadcrumbs')} home={t('app.home')} current={title} />}
    />,
    locale
  );
}

function wayBack(locale: Locale) {
  const t = textsIn(locale);
  return page
    .getByRole('navigation', { name: t('app.breadcrumbs') })
    .getByRole('link', { name: t('app.home') });
}

function field(locale: Locale, name: 'name' | 'email' | 'message') {
  return page.getByLabelText(textsIn(locale)(`contact.${name}`), { exact: true });
}

async function fill(locale: Locale): Promise<void> {
  await userEvent.fill(field(locale, 'name'), 'Ane Etxeberria');
  await userEvent.fill(field(locale, 'email'), 'ane@example.org');
  await userEvent.fill(field(locale, 'message'), 'Kaixo!');
}

async function send(locale: Locale): Promise<void> {
  await userEvent.click(page.getByRole('button', { name: textsIn(locale)('contact.send') }));
}

function trap(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[name="website"]');
  if (input === null) {
    throw new Error('the form has no trap');
  }
  return input;
}

describe('the contact form', () => {
  it('sends the message in the language of the page, thanks the visitor and leads back to the CV', async () => {
    const t = textsIn('es');
    const sent = answering(status(202, { requestId: '019b4a7e-0000-8000-8000-000000000000' }));
    await open('es');
    await expect.element(wayBack('es')).toHaveAttribute('href', '/es');
    await fill('es');
    await send('es');

    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(`${t('contact.sentTitle')}${t('contact.sentText')}`);
    expect(sent).toEqual([
      {
        url: `${location.origin}/api/v1/contact-messages`,
        method: 'POST',
        body: {
          name: 'Ane Etxeberria',
          email: 'ane@example.org',
          message: 'Kaixo!',
          website: '',
          language: 'es',
        },
      },
    ]);
    expect(document.activeElement?.textContent).toContain(t('contact.sentTitle'));
    await expect
      .element(page.getByRole('link', { name: t('contact.back') }))
      .toHaveAttribute('href', '/es');
    await expect.element(wayBack('es')).toHaveAttribute('href', '/es');
    expect(document.querySelector('form')).toBeNull();
    expect(rum.recordInteraction).toHaveBeenCalledExactlyOnceWith('contact.message_sent');
  });

  it('marks each field that fails, counts them above the form, and sends nothing', async () => {
    const t = textsIn('en');
    const sent = answering(status(202));
    await open('en');
    await send('en');

    const summary = page.getByRole('alert');
    await expect.element(summary).toHaveTextContent(t('contact.fix', { count: 3 }));
    await expect.element(field('en', 'name')).toHaveAttribute('aria-invalid', 'true');
    await expect.element(field('en', 'name')).toHaveFocus();
    expect(page.getByText(t('fields.required')).elements()).toHaveLength(3);

    await userEvent.fill(field('en', 'name'), 'Ane Etxeberria');
    await userEvent.fill(field('en', 'email'), 'not an address');
    await expect.element(summary).toHaveTextContent(t('contact.fix', { count: 2 }));
    await expect.element(page.getByText(t('fields.email'))).toBeVisible();
    await expect.element(field('en', 'name')).not.toHaveAttribute('aria-invalid');
    expect(sent).toEqual([]);
    expect(rum.recordInteraction).not.toHaveBeenCalled();
  });

  it('keeps the message and says to try again in an hour when the visitor has sent too many', async () => {
    const t = textsIn('es');
    answering(status(429, { code: 'rate_limit.exceeded' }));
    await open('es');
    await fill('es');
    await send('es');

    await expect.element(page.getByRole('alert')).toHaveTextContent(t('contact.limited'));
    await expect.element(field('es', 'message')).toHaveValue('Kaixo!');
    expect(rum.recordInteraction).not.toHaveBeenCalled();
  });

  it('keeps the message and says it did not go when the API fails or cannot be reached', async () => {
    const t = textsIn('en');
    const failed = answering(status(500));
    await open('en');
    await fill('en');
    await send('en');

    await expect.element(page.getByRole('alert')).toHaveTextContent(t('contact.failed'));
    expect(failed).toHaveLength(1);

    const unreachable = answering(async () => {
      throw new TypeError('Failed to fetch');
    });
    await send('en');

    await expect.element(page.getByRole('alert')).toHaveTextContent(t('contact.failed'));
    expect(unreachable).toHaveLength(1);
    await expect.element(field('en', 'message')).toHaveValue('Kaixo!');
    expect(rum.recordInteraction).not.toHaveBeenCalled();
  });

  it('keeps the trap away from people and from the keyboard, and sends what a bot typed in it', async () => {
    const t = textsIn('en');
    const sent = answering(status(202));
    await open('en');

    expect(trap().closest('[aria-hidden="true"]')).not.toBeNull();
    expect(trap().tabIndex).toBe(-1);
    expect(trap().autocomplete).toBe('off');
    await userEvent.click(field('en', 'message'));
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: t('contact.send') })).toHaveFocus();

    await fill('en');
    await userEvent.fill(page.elementLocator(trap()), 'https://spam.example');
    await send('en');

    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(`${t('contact.sentTitle')}${t('contact.sentText')}`);
    expect(sent.map(({ body }) => body)).toEqual([
      {
        name: 'Ane Etxeberria',
        email: 'ane@example.org',
        message: 'Kaixo!',
        website: 'https://spam.example',
        language: 'en',
      },
    ]);
  });
});
