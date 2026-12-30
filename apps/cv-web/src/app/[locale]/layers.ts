import type { LayerStackLayer } from '@zigordev/ui';
import type { Project } from './cv.ts';
import { logoOf } from './product-logo.ts';
import { hasProjectPage } from './projects/[project]/project-pages.ts';

export function layerFor(project: Project): LayerStackLayer {
  const { id, title, kind, logo } = project;
  const planned = !hasProjectPage(project);
  return {
    id,
    name: title,
    note: kind,
    href: planned ? `#projects-${id}` : `/projects/${id}`,
    planned,
    logo: logo === undefined ? undefined : logoOf(logo),
  };
}
