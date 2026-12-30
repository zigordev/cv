import { Breadcrumbs } from '@zigordev/ui';
import { Link } from '../../lib/link.ts';

export interface WayBackProps {
  readonly label: string;
  readonly home: string;
  readonly current: string;
}

export function WayBack({ label, home, current }: WayBackProps) {
  return (
    <Breadcrumbs
      label={label}
      links={[{ href: '/', label: home }]}
      renderLink={({ href }) => <Link href={href} />}
      current={current}
    />
  );
}
