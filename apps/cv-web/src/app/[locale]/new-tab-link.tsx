import type { ReactNode } from 'react';

export interface NewTabLinkProps {
  readonly href: string;
  readonly note: string;
  readonly children: ReactNode;
}

export function NewTabLink({ href, note, children }: NewTabLinkProps) {
  return (
    <a href={href} target="_blank" rel="noopener">
      {children}
      <span className="ds-visually-hidden"> {note}</span>
    </a>
  );
}
