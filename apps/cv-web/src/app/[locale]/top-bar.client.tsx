'use client';

import { Avatar, Button, HeaderNav, Icon, LinkButton, type PageLink, TopBar } from '@zigordev/ui';
import { useTranslations } from 'next-intl';
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { Link, usePathname } from '../../i18n/navigation.ts';
import type { Cv } from './cv.ts';
import { CvAsk } from './cv-ask.client.tsx';
import styles from './top-bar.module.css';

export const sections = [
  'experience',
  'projects',
  'skills',
  'education',
  'languages',
  'contact',
] as const;

const askBar = 'ask-bar';

const coveredByTheBar = 96;

function readingLine(): number {
  return Math.min(window.innerHeight * 0.3, 240);
}

function isWhollyShown(element: Element): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return top >= 0 && bottom <= window.innerHeight + 1;
}

function sectionBeingRead(): string | undefined {
  const shown = sections.map((id) => document.getElementById(id)).filter((part) => part !== null);
  const last = shown.at(-1);
  if (last !== undefined && isWhollyShown(last)) {
    const target = document.getElementById(window.location.hash.slice(1));
    const chosen = shown.find((section) => section.contains(target));
    return (chosen !== undefined && isWhollyShown(chosen) ? chosen : last).id;
  }
  const line = readingLine();
  return shown.findLast((section) => section.getBoundingClientRect().top <= line)?.id;
}

function isAskBarShown(): boolean {
  const box = document.getElementById(askBar)?.getBoundingClientRect();
  return box !== undefined && box.bottom > coveredByTheBar && box.top < window.innerHeight;
}

interface Reading {
  readonly section: string | undefined;
  readonly askBarShown: boolean;
}

export function useReading(page: string): Reading {
  const [section, setSection] = useState<string>();
  const [askBarShown, setAskBarShown] = useState(page === '/');
  useLayoutEffect(() => {
    if (page !== '/') {
      setSection(undefined);
      setAskBarShown(false);
      return;
    }
    function read(): void {
      setSection(sectionBeingRead());
      setAskBarShown(isAskBarShown());
    }
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
      window.removeEventListener('hashchange', read);
    };
  }, [page]);
  return { section, askBarShown };
}

export interface CvTopBarProps {
  readonly name: string;
  readonly nav: Cv['nav'];
  readonly links: readonly PageLink[];
  readonly languages: ReactNode;
  readonly askable: boolean;
}

export function CvTopBar({ name, nav, links, languages, askable }: CvTopBarProps) {
  const pathname = usePathname();
  const { section, askBarShown } = useReading(pathname);
  const [asking, setAsking] = useState(false);
  const t = useTranslations('search.ask');

  function goToTheTop(): void {
    if (pathname === '/') {
      window.scrollTo(0, 0);
    }
  }

  function askButton(place: string | undefined): ReactNode {
    if (!askable) {
      return null;
    }
    return (
      <Button
        className={`${styles.ask} ${place}`}
        data-away={askBarShown ? '' : undefined}
        aria-haspopup="dialog"
        startIcon={<Icon name="sparkles" />}
        onClick={() => setAsking(true)}
      >
        <span className={styles.askLabel}>{t('button')}</span>
      </Button>
    );
  }

  return (
    <>
      <TopBar
        className={styles.bar}
        start={
          <LinkButton
            render={<Link href="/" onClick={goToTheTop} />}
            variant="ghost"
            tone="neutral"
          >
            <Avatar name={name} src="/photo" />
            {name}
          </LinkButton>
        }
        nav={
          <>
            {askButton(styles.beforeTheMenu)}
            <HeaderNav
              className={styles.nav}
              label={nav.label}
              links={links}
              pathname={pathname}
              inView={links.find((link) => link.href.endsWith(`#${section}`))?.href}
              switchAt={900}
              title={name}
              menuLabel={nav.menu}
              closeLabel={nav.close}
              footer={<div className={styles.menuLanguages}>{languages}</div>}
            />
          </>
        }
        end={
          <>
            {askButton(styles.beforeTheLanguages)}
            {languages}
          </>
        }
      />
      {askable ? <CvAsk field={false} open={asking} onOpenChange={setAsking} /> : null}
    </>
  );
}
