import type { ComponentPropsWithRef } from 'react';
import { vi } from 'vitest';
import { homeOf, type Locale } from '../src/i18n/locales.ts';

export const router = { push: vi.fn(), prefetch: vi.fn() };

interface TestLinkProps extends ComponentPropsWithRef<'a'> {
  readonly prefetch?: boolean;
}

export const followed = vi.fn();

function Link({ href = '', prefetch: _, onClick, ...props }: TestLinkProps) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          followed(href);
        }
        event.preventDefault();
      }}
    />
  );
}

export const navigation = {
  Link,
  getPathname: ({ locale }: { readonly locale: Locale }) => homeOf(locale),
  usePathname: () => '/',
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
};
