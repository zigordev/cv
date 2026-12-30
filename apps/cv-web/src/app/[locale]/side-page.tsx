import type { ReactNode } from 'react';
import { PageTitle } from './page-title.tsx';
import styles from './side-page.module.css';

export interface SidePageProps {
  readonly title: string;
  readonly crumbs?: ReactNode;
  readonly text?: string;
  readonly action?: ReactNode;
  readonly foot?: ReactNode;
  readonly children?: ReactNode;
}

export function SidePage({ title, crumbs, text, action, foot, children }: SidePageProps) {
  return (
    <div className={crumbs === undefined ? styles.page : `${styles.page} ${styles.led}`}>
      <div className={styles.head}>
        {crumbs}
        <PageTitle title={title}>
          {text === undefined ? null : <p className={styles.text}>{text}</p>}
          {action === undefined ? null : <div className={styles.action}>{action}</div>}
        </PageTitle>
      </div>
      {children === undefined ? null : <div className={styles.main}>{children}</div>}
      {foot === undefined ? null : <div className={styles.foot}>{foot}</div>}
    </div>
  );
}
