'use client';

import { Icon } from '@zigordev/ui';
import { type MouseEvent, useEffect } from 'react';
import { LayerStack } from '../../drawings/layer-stack.client.tsx';
import type { Layer } from '../../drawings/stack.ts';
import { Link, useRouter } from '../../i18n/navigation.ts';
import type { Project } from './cv.ts';
import styles from './project-layers.module.css';
import { ProjectStatus } from './project-status.tsx';
import { layerOf, useSystem } from './system.client.tsx';

const roomToFly = '(width >= 60rem) and (prefers-reduced-motion: no-preference)';

export interface ProjectLayer
  extends Layer,
    Pick<Project, 'status' | 'live' | 'description' | 'stack'> {}

export interface ProjectLayersProps {
  readonly title: string;
  readonly lede: string;
  readonly how: string;
  readonly layers: readonly ProjectLayer[];
}

function flag(is: boolean): '' | undefined {
  return is ? '' : undefined;
}

export function ProjectLayers({ title, lede, how, layers }: ProjectLayersProps) {
  const router = useRouter();
  const { chosen, cited, leaving, choose, leave } = useSystem();
  const address = layers.find(({ id }) => id === chosen)?.href;

  useEffect(() => {
    function readTheAddress(): void {
      const layer = layerOf(window.location.hash.slice(1));
      if (layer !== undefined && layers.some(({ id }) => id === layer)) {
        choose(layer);
      }
    }
    readTheAddress();
    window.addEventListener('hashchange', readTheAddress);
    return () => window.removeEventListener('hashchange', readTheAddress);
  }, [layers, choose]);

  useEffect(() => () => leave(false), [leave]);

  function open(event: MouseEvent, id: string): void {
    const href = layers.find((layer) => layer.id === id)?.href;
    if (href === undefined || !window.matchMedia(roomToFly).matches) {
      return;
    }
    event.preventDefault();
    router.prefetch(href, { kind: 'full' });
    choose(id);
    leave(true);
  }

  function go(): void {
    if (address !== undefined) {
      router.push(address);
    }
  }

  return (
    <>
      <div id="projects" tabIndex={-1} className={styles.about} data-leaving={flag(leaving)}>
        <h2>{title}</h2>
        <p>{lede}</p>
      </div>
      <div className={styles.map}>
        <LayerStack
          label={title}
          layers={layers}
          chosen={chosen}
          cited={cited?.flatMap((part) => layerOf(part) ?? [])}
          leaving={leaving}
          onChoose={choose}
          onOpen={open}
          onGone={go}
        />
      </div>
      <div className={styles.details} aria-live="polite" data-leaving={flag(leaving)}>
        {layers.map((layer) => (
          <article
            key={layer.id}
            id={`projects-${layer.id}`}
            tabIndex={-1}
            className={styles.layer}
            data-chosen={flag(layer.id === chosen)}
          >
            <h3 className={styles.name}>
              {layer.name} <ProjectStatus live={layer.live}>{layer.status}</ProjectStatus>
            </h3>
            <p className={styles.kind}>{layer.note}</p>
            <p>{layer.description}</p>
            <p className={styles.stack}>{layer.stack}</p>
            {layer.href === undefined ? null : (
              <Link
                href={layer.href}
                prefetch={false}
                className={styles.how}
                aria-label={`${how}: ${layer.name}`}
                onClick={(event) => {
                  if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) {
                    open(event, layer.id);
                  }
                }}
              >
                {how}
                <Icon name="arrow-right" />
              </Link>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
