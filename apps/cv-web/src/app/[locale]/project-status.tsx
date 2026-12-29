import styles from './project-status.module.css';

export interface ProjectStatusProps {
  readonly live: boolean;
  readonly children: string;
}

export function ProjectStatus({ live, children }: ProjectStatusProps) {
  return (
    <span className={styles.status} data-live={live ? '' : undefined}>
      {children}
    </span>
  );
}
