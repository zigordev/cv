import type { Layer, Logo } from '../src/drawings/stack.ts';

const square: Logo = { path: 'M8 8H40V40H8Z', fillRule: 'nonzero' };

export const layers: readonly Layer[] = [
  { id: 'base', name: 'Base', note: 'Shared base', href: '/projects/base' },
  { id: 'service', name: 'Service', note: 'Shared service', href: '/projects/service' },
  { id: 'app', name: 'App', note: 'Product', href: '/projects/app', logo: square },
  { id: 'idea', name: 'Idea', note: 'Product', logo: square },
];
