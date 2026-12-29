import { PageSection, type PageSectionProps } from '@zigordev/ui';
import styles from './section.module.css';

export type SectionProps = Pick<PageSectionProps, 'id' | 'title' | 'end' | 'children'>;

export function Section({ id, ...props }: SectionProps) {
  return (
    <PageSection
      {...props}
      id={id}
      tabIndex={id === undefined ? undefined : -1}
      className={styles.section}
      layout="aside"
    />
  );
}
