'use client';

import { recordInteraction } from '@zigordev/rum';
import {
  type IconName,
  SearchAnswer,
  SearchBar,
  type SearchGroup,
  SearchMatch,
  type SearchSource,
} from '@zigordev/ui';
import { createCvApiClient } from 'cv-api-client';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type ComponentPropsWithRef, type ReactNode, useMemo, useRef, useState } from 'react';
import { type Locale, pathIn } from '../../i18n/locales.ts';
import type { EntryKind, SearchSetup } from './cv.ts';
import styles from './cv-search.module.css';
import { findEntries, termsOf } from './search.ts';

const icons: Readonly<Record<EntryKind, IconName>> = {
  experience: 'briefcase',
  projects: 'layers',
  skills: 'wrench',
  education: 'graduation-cap',
};

const kindOrder: readonly EntryKind[] = ['experience', 'projects', 'skills', 'education'];

export const longestQuestion = 500;

const tooMany = 429;

const switchedOff = 503;

const suggestionMark = 'try-';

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

export function jumpTo(id: string, home: string, go: (address: string) => void): void {
  const target = document.getElementById(id);
  if (target === null) {
    go(`${home}#${id}`);
    return;
  }
  window.history.replaceState(window.history.state, '', `#${id}`);
  target.scrollIntoView({ block: 'start' });
  target.focus({ preventScroll: true });
}

function afterTheSearchCloses(action: () => void): void {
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

export interface CvSearchProps extends SearchSetup {
  readonly field?: boolean;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}

export function CvSearch({
  home,
  askable,
  texts,
  entries,
  kinds,
  places,
  field = true,
  open,
  onOpenChange,
}: CvSearchProps) {
  const router = useRouter();
  const language = useLocale();
  const t = useTranslations('search.ask');
  const [value, setValue] = useState('');
  const [ownOpen, setOwnOpen] = useState(false);
  const [asked, setAsked] = useState<Asked>();
  const asking = useRef<AbortController | undefined>(undefined);
  const suggestions = useMemo(() => [t('tryKafka'), t('tryPlatform'), t('tryBackups')], [t]);
  const groups = useMemo<SearchGroup[]>(() => {
    if (value.trim() === '') {
      const goTo: SearchGroup = {
        label: texts.goTo,
        results: places.map((place) => ({ id: place.id, label: place.label, icon: place.icon })),
      };
      if (!askable) {
        return [goTo];
      }
      return [
        {
          label: t('tryAsking'),
          results: suggestions.map((suggestion, index) => ({
            id: `${suggestionMark}${index}`,
            label: suggestion,
            icon: 'sparkles',
          })),
        },
        goTo,
      ];
    }
    const terms = termsOf(value);
    const found = findEntries(entries, value);
    return kindOrder
      .map((kind) => ({
        label: kinds[kind],
        results: found
          .filter((entry) => entry.kind === kind)
          .map((entry) => ({
            id: entry.id,
            label: <SearchMatch text={entry.label} terms={terms} />,
            description: <SearchMatch text={entry.description} terms={terms} />,
            icon: icons[kind],
          })),
      }))
      .filter((group) => group.results.length > 0);
  }, [value, entries, kinds, places, texts.goTo, askable, suggestions, t]);

  function forget(): void {
    asking.current?.abort();
    asking.current = undefined;
    setAsked(undefined);
  }

  function changeOpen(next: boolean): void {
    setOwnOpen(next);
    onOpenChange?.(next);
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
    const reply = await askClaude(question, language, controller.signal);
    if (asking.current !== controller) {
      return;
    }
    asking.current = undefined;
    recordInteraction('search.question_asked', { outcome: outcomeOf(reply) });
    setAsked({ question, reply });
  }

  function follow(address: string): void {
    close();
    setValue('');
    const [path, id] = address.split('#');
    afterTheSearchCloses(() => {
      if (path === home && id !== undefined) {
        jumpTo(id, home, (fallback) => router.push(fallback));
      } else {
        router.push(address);
      }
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

  const typed = value.trim();
  return (
    <SearchBar
      label={texts.label}
      placeholder={texts.placeholder}
      shortPlaceholder={texts.shortPlaceholder}
      closeLabel={texts.close}
      emptyLabel={texts.empty}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        forget();
      }}
      groups={groups}
      onSelect={(result) => {
        const suggestion = result.id.startsWith(suggestionMark)
          ? suggestions[Number(result.id.slice(suggestionMark.length))]
          : undefined;
        if (suggestion !== undefined) {
          setValue(suggestion);
          changeOpen(true);
          void ask(suggestion);
          return;
        }
        const kind = entries.find((entry) => entry.id === result.id)?.kind ?? 'section';
        recordInteraction('search.result_chosen', { kind });
        setValue('');
        afterTheSearchCloses(() => jumpTo(result.id, home, (address) => router.push(address)));
      }}
      ask={
        askable && typed !== ''
          ? { label: t('row', { question: typed }), description: t('rowText'), badge: t('badge') }
          : undefined
      }
      askLabel={askable && field ? t('button') : undefined}
      onAsk={askable ? (question) => void ask(question) : undefined}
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
      size={field ? 'lg' : 'md'}
      field={field}
      switchAt={900}
      open={open ?? ownOpen}
      onOpenChange={changeOpen}
    />
  );
}
