import type { Layer } from '../../drawings/stack.ts';
import type { Project } from './cv.ts';
import { logoOf } from './product-logo.ts';
import { hasProjectPage } from './projects/[project]/project-pages.ts';

export function layerFor(project: Project): Layer {
  const { id, title, kind, logo } = project;
  return {
    id,
    name: title,
    note: kind,
    href: hasProjectPage(project) ? `/projects/${id}` : undefined,
    logo: logo === undefined ? undefined : logoOf(logo),
  };
}
