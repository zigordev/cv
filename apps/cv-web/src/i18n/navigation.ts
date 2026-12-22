import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing.ts';

export { useSearchParams } from 'next/navigation';

export const { Link, getPathname, redirect, usePathname, useRouter } = createNavigation(routing);
