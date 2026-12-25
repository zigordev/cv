import { CompanyLogo, Icon, LinkButton } from '@zigordev/ui';
import { Link } from '../../lib/link.ts';
import { pdfName } from '../../print/file.ts';
import styles from './bar-actions.module.css';
import type { Cv } from './cv.ts';

export interface ActionsProps {
  readonly cv: Cv;
  readonly pdf: string;
}

const quiet = { variant: 'ghost', tone: 'neutral' } as const;

export function Actions({ cv, pdf }: ActionsProps) {
  return (
    <div className={styles.actions}>
      <LinkButton
        {...quiet}
        className={styles.action}
        href={pdf}
        download={pdfName}
        aria-label={cv.download}
        startIcon={<Icon name="download" />}
      >
        <span className={styles.label}>{cv.download}</span>
      </LinkButton>
      <LinkButton
        {...quiet}
        className={styles.action}
        render={<Link href="/contact" />}
        aria-label={cv.contact.title}
        startIcon={<Icon name="mail" />}
      >
        <span className={styles.label}>{cv.contact.title}</span>
      </LinkButton>
    </div>
  );
}

export interface ProfilesProps extends Pick<Cv['contact'], 'profiles'> {
  readonly note: string;
}

export function Profiles({ profiles, note }: ProfilesProps) {
  return (
    <div className={styles.actions}>
      {profiles.map(({ company, label, href }) => (
        <LinkButton
          key={company}
          {...quiet}
          className={styles.profile}
          href={href}
          target="_blank"
          rel="noopener"
          iconOnly
          aria-label={`${label} ${note}`}
        >
          <CompanyLogo name={company} />
        </LinkButton>
      ))}
    </div>
  );
}

export function MenuActions({ cv, pdf }: ActionsProps) {
  return (
    <>
      <LinkButton
        className={styles.wide}
        size="lg"
        href={pdf}
        download={pdfName}
        startIcon={<Icon name="download" />}
      >
        {cv.download}
      </LinkButton>
      <LinkButton
        className={styles.wide}
        variant="outline"
        tone="neutral"
        size="lg"
        render={<Link href="/contact" />}
        startIcon={<Icon name="mail" />}
      >
        {cv.contact.title}
      </LinkButton>
    </>
  );
}
