'use client';

import { Avatar, Button, Icon, LinkButton, Sheet, TopBar } from '@zigordev/ui';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Link, usePathname } from '../../i18n/navigation.ts';
import type { Cv } from './cv.ts';
import { CvAsk } from './cv-ask.client.tsx';
import styles from './top-bar.module.css';

const wholeBar = '(width >= 37.5rem)';

interface MenuProps {
  readonly title: string;
  readonly nav: Cv['nav'];
  readonly children: ReactNode;
}

function Menu({ title, nav, children }: MenuProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const whole = window.matchMedia(wholeBar);
    const close = () => setOpen(false);
    whole.addEventListener('change', close);
    return () => whole.removeEventListener('change', close);
  }, []);

  const closeOnItsLinks = useCallback((parts: HTMLElement | null) => {
    function follow({ target }: Event): void {
      if (target instanceof Element && target.closest('a')) {
        setOpen(false);
      }
    }
    parts?.addEventListener('click', follow);
    return () => parts?.removeEventListener('click', follow);
  }, []);

  return (
    <Sheet
      title={title}
      closeLabel={nav.close}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button iconOnly aria-label={nav.menu} variant="ghost" tone="neutral" size="lg">
          <Icon name="menu" />
        </Button>
      }
    >
      <div ref={closeOnItsLinks} className={styles.menu}>
        {children}
      </div>
    </Sheet>
  );
}

export interface CvTopBarProps {
  readonly name: string;
  readonly photo?: string;
  readonly nav: Cv['nav'];
  readonly languages: ReactNode;
  readonly actions: ReactNode;
  readonly menuActions: ReactNode;
  readonly profiles: ReactNode;
  readonly askable: boolean;
}

export function CvTopBar({
  name,
  photo,
  nav,
  languages,
  actions,
  menuActions,
  profiles,
  askable,
}: CvTopBarProps) {
  const pathname = usePathname();

  function goToTheTop(): void {
    if (pathname === '/') {
      window.scrollTo(0, 0);
    }
  }

  return (
    <TopBar
      className={styles.bar}
      start={
        <LinkButton
          className={styles.home}
          render={<Link href="/" onClick={goToTheTop} />}
          aria-label={name}
          variant="ghost"
          tone="neutral"
        >
          <Avatar name={name} src={photo} />
          <span className={askable ? styles.nameBesideAsk : undefined}>{name}</span>
        </LinkButton>
      }
      nav={
        <>
          {askable ? (
            <div className={styles.ask}>
              <CvAsk />
            </div>
          ) : null}
          <div className={styles.onAPhone}>
            <div className={styles.besideTheMenu}>{actions}</div>
            <Menu title={name} nav={nav}>
              {menuActions}
              {profiles}
              {languages}
            </Menu>
          </div>
        </>
      }
      end={
        <>
          {actions}
          {profiles}
          {languages}
        </>
      }
    />
  );
}
