'use client';

import { recordInteraction } from '@zigordev/rum';
import { SearchAnswer, SearchBar, type SearchGroup, type SearchSource } from '@zigordev/ui';
import { createCvApiClient } from 'cv-api-client';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type ComponentPropsWithRef, type ReactNode, useRef, useState } from 'react';
import { homeOf, type Locale, pathIn } from '../../i18n/locales.ts';
import styles from './cv-ask.module.css';
import { layerOf, partOf, useSystem } from './system.client.tsx';

export const longestQuestion = 500;

const tooMany = 429;

const switchedOff = 503;

const askClient = createCvApiClient({
  baseUrl: '',
  fetch: (request) => globalThis.fetch(request),
});

export type Refusal = 'not_in_cv' | 'contact' | 'speculation' | 'off_topic';

export type Trouble = 'limited' | 'budget_spent' | 'unavailable' | 'failed' | 'too_long';

export type Reply =
  | {
      readonly kind: 'answered';
      readonly answer: string;
      readonly sources: readonly SearchSource[];
    }
  | { readonly kind: 'refused'; readonly refusal: Refusal }
  | { readonly kind: 'trouble'; readonly trouble: Trouble };

interface Asked {
  readonly question: string;
  readonly reply?: Reply | undefined;
}

export function outcomeOf(reply: Reply): string {
  switch (reply.kind) {
    case 'answered':
      return 'answered';
    case 'refused':
      return reply.refusal;
    case 'trouble':
      return reply.trouble;
  }
}

export async function askClaude(
  question: string,
  language: Locale,
  signal: AbortSignal
): Promise<Reply> {
  if (question.length > longestQuestion) {
    return { kind: 'trouble', trouble: 'too_long' };
  }
  try {
    const { data, error, response } = await askClient.POST('/api/v1/questions', {
      body: { question, language },
      signal,
    });
    if (data !== undefined) {
      return data.outcome === 'answered'
        ? {
            kind: 'answered',
            answer: data.answer,
            sources: data.sources.map((source) => ({ href: source.path, label: source.label })),
          }
        : { kind: 'refused', refusal: data.refusal };
    }
    if (response.status === tooMany) {
      const spent = error?.code === 'question.budget_spent';
      return { kind: 'trouble', trouble: spent ? 'budget_spent' : 'limited' };
    }
    return { kind: 'trouble', trouble: response.status === switchedOff ? 'unavailable' : 'failed' };
  } catch {
    return { kind: 'trouble', trouble: 'failed' };
  }
}

function afterTheSheetCloses(action: () => void): void {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(action);
  });
}

interface FollowLinkProps extends ComponentPropsWithRef<'a'> {
  readonly onFollow: (href: string) => void;
}

function FollowLink({ href = '', onFollow, onClick, ...props }: FollowLinkProps) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        onFollow(href);
      }}
    />
  );
}

export function CvAsk() {
  const router = useRouter();
  const { choose, cite } = useSystem();
  const language = useLocale();
  const home = homeOf(language);
  const bar = useTranslations('search');
  const t = useTranslations('search.ask');
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState<Asked>();
  const asking = useRef<AbortController | undefined>(undefined);
  const typed = value.trim();
  const suggestions: SearchGroup = {
    label: t('tryAsking'),
    results: [t('tryKafka'), t('tryPlatform'), t('tryBackups')].map((question) => ({
      id: question,
      label: question,
      icon: 'sparkles',
    })),
  };

  function forget(): void {
    asking.current?.abort();
    asking.current = undefined;
    setAsked(undefined);
    cite(undefined);
  }

  function changeOpen(next: boolean): void {
    setOpen(next);
    if (!next) {
      forget();
    }
  }

  function close(): void {
    changeOpen(false);
  }

  async function ask(question: string): Promise<void> {
    asking.current?.abort();
    const controller = new AbortController();
    asking.current = controller;
    setAsked({ question });
    cite(undefined);
    const reply = await askClaude(question, language, controller.signal);
    if (asking.current !== controller) {
      return;
    }
    asking.current = undefined;
    recordInteraction('search.question_asked', { outcome: outcomeOf(reply) });
    setAsked({ question, reply });
    if (reply.kind === 'answered') {
      cite(reply.sources.flatMap(({ href }) => partOf(href) ?? []));
    }
  }

  function follow(address: string): void {
    close();
    setValue('');
    const layer = layerOf(partOf(address) ?? '');
    if (layer !== undefined) {
      choose(layer);
    }
    const [path, id] = address.split('#');
    afterTheSheetCloses(() => {
      const target = path === home && id !== undefined ? document.getElementById(id) : null;
      if (target === null) {
        router.push(address);
        return;
      }
      window.history.replaceState(window.history.state, '', `#${id}`);
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    });
  }

  function toContact(chunks: ReactNode): ReactNode {
    return (
      <FollowLink className={styles.link} href={pathIn(language, '/contact')} onFollow={follow}>
        {chunks}
      </FollowLink>
    );
  }

  function toPrivacy(chunks: ReactNode): ReactNode {
    return (
      <FollowLink className={styles.link} href={pathIn(language, '/privacy#ask')} onFollow={follow}>
        {chunks}
      </FollowLink>
    );
  }

  function refusalText(refusal: Refusal): ReactNode {
    switch (refusal) {
      case 'not_in_cv':
        return t.rich('notInCv', { link: toContact });
      case 'contact':
        return t.rich('contact', { link: toContact });
      case 'speculation':
        return t.rich('speculation', { link: toContact });
      case 'off_topic':
        return t('offTopic');
    }
  }

  function troubleText(trouble: Trouble): ReactNode {
    switch (trouble) {
      case 'limited':
        return t.rich('limited', { link: toContact });
      case 'budget_spent':
        return t('budgetSpent');
      case 'unavailable':
        return t('unavailable');
      case 'too_long':
        return t('tooLong', { longest: longestQuestion });
      case 'failed':
        return t('failed');
    }
  }

  function replyText(reply: Reply | undefined): ReactNode {
    if (reply === undefined) {
      return t('reading');
    }
    switch (reply.kind) {
      case 'answered':
        return <p>{reply.answer}</p>;
      case 'refused':
        return <p>{refusalText(reply.refusal)}</p>;
      case 'trouble':
        return <p>{troubleText(reply.trouble)}</p>;
    }
  }

  return (
    <SearchBar
      label={bar('label')}
      placeholder={t('placeholder')}
      shortPlaceholder={t('shortPlaceholder')}
      closeLabel={bar('close')}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        forget();
      }}
      groups={typed === '' ? [suggestions] : []}
      onSelect={({ id: question }) => {
        setValue(question);
        changeOpen(true);
        void ask(question);
      }}
      ask={
        typed === ''
          ? undefined
          : { label: t('row', { question: typed }), description: t('rowText'), badge: t('badge') }
      }
      askLabel={t('button')}
      onAsk={(question) => void ask(question)}
      answer={
        asked === undefined ? undefined : (
          <SearchAnswer
            question={asked.question}
            by={t('by')}
            pending={asked.reply === undefined}
            sourcesLabel={t('sources')}
            sources={asked.reply?.kind === 'answered' ? asked.reply.sources : []}
            renderLink={() => <FollowLink onFollow={follow} />}
            note={t.rich('note', { link: toPrivacy })}
            newQuestionLabel={t('newQuestion')}
            onNewQuestion={() => {
              forget();
              setValue('');
            }}
          >
            {replyText(asked.reply)}
          </SearchAnswer>
        )
      }
      switchAt={900}
      open={open}
      onOpenChange={changeOpen}
    />
  );
}
