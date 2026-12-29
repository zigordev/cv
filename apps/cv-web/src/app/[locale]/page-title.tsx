import type { ReactNode } from 'react';
import styles from './page-title.module.css';

export interface PageTitleProps {
  readonly title: string;
  readonly label?: ReactNode;
  readonly children?: ReactNode;
}

export function PageTitle({ title, label, children }: PageTitleProps) {
  return (
    <header className={styles.header}>
      <h1>{title}</h1>
      {label === undefined ? null : <p className={styles.label}>{label}</p>}
      {children}
    </header>
  );
}
