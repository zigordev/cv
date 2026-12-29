import type { ReactNode } from 'react';
import { PageTitle } from './page-title.tsx';
import styles from './side-page.module.css';

export interface SidePageProps {
  readonly title: string;
  readonly text?: string;
  readonly action?: ReactNode;
  readonly foot?: ReactNode;
  readonly children?: ReactNode;
}

export function SidePage({ title, text, action, foot, children }: SidePageProps) {
  return (
    <div className={styles.page}>
      <PageTitle title={title}>
        {text === undefined ? null : <p className={styles.text}>{text}</p>}
        {action === undefined ? null : <div className={styles.action}>{action}</div>}
      </PageTitle>
      {children === undefined ? null : <div className={styles.main}>{children}</div>}
      {foot === undefined ? null : <div className={styles.foot}>{foot}</div>}
    </div>
  );
}
