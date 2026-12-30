import type { LayerStackLayer, LayerStackLogo } from '@zigordev/ui';

const square: LayerStackLogo = { path: 'M8 8H40V40H8Z', fillRule: 'nonzero' };

export const layers: readonly LayerStackLayer[] = [
  { id: 'base', name: 'Base', note: 'Shared base', href: '/projects/base' },
  { id: 'service', name: 'Service', note: 'Shared service', href: '/projects/service' },
  { id: 'app', name: 'App', note: 'Product', href: '/projects/app', logo: square },
  {
    id: 'idea',
    name: 'Idea',
    note: 'Product',
    href: '#projects-idea',
    planned: true,
    logo: square,
  },
];

export function layersWith(products: number): readonly LayerStackLayer[] {
  const more = Array.from({ length: products - 2 }, (_, index) => ({
    id: `idea-${index + 2}`,
    name: `Idea ${index + 2}`,
    note: 'Product',
    href: `#projects-idea-${index + 2}`,
    planned: true,
    logo: square,
  }));
  return [...layers, ...more];
}
