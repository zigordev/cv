'use client';

import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { Link } from '../i18n/navigation.ts';
import { climbingAt, lyingAt, type Slab, sideOf, topOf } from './isometry.ts';
import styles from './layer-stack.module.css';
import {
  frameOf,
  type Layer,
  levelOf,
  middleOf,
  onTile,
  plateAt,
  plateNameOn,
  plateNoteOn,
  postsOn,
  stackOf,
  thicknessAt,
  tileAt,
} from './stack.ts';

const landing = 500;

export interface LayerStackProps {
  readonly label: string;
  readonly layers: readonly Layer[];
  readonly chosen: string;
  readonly cited?: readonly string[] | undefined;
  readonly leaving?: boolean;
  readonly onChoose: (id: string) => void;
  readonly onOpen: (event: MouseEvent, id: string) => void;
  readonly onGone: () => void;
}

function flag(is: boolean): '' | undefined {
  return is ? '' : undefined;
}

function isPlain(event: MouseEvent): boolean {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

function Faces({ slab, thickness }: { readonly slab: Slab; readonly thickness: number }) {
  return (
    <>
      <path className={styles.side} d={sideOf(slab, thickness)} />
      <path className={styles.top} d={topOf(slab)} />
    </>
  );
}

export function LayerStack({
  label,
  layers,
  chosen,
  cited,
  leaving = false,
  onChoose,
  onOpen,
  onGone,
}: LayerStackProps) {
  const svg = useRef<SVGSVGElement>(null);
  const wasChosen = useRef(true);
  const gone = useEffectEvent(onGone);
  const stack = useMemo(() => stackOf(layers), [layers]);
  const { plates, tiles, floor } = stack;
  const top = plates.length;
  const openAt = levelOf(stack, chosen);
  const frame = frameOf(stack);

  useLayoutEffect(() => {
    const drawing = svg.current;
    if (!leaving || drawing === null) {
      return;
    }
    const { left, top: above, width } = drawing.getBoundingClientRect();
    const { x, y, width: across } = frameOf(stack);
    const [middle, height] = middleOf(stack, chosen);
    const scale = width / across;
    drawing.style.setProperty(
      '--away-x',
      `${(window.innerWidth / 2 - left) / scale + x - middle}px`
    );
    drawing.style.setProperty('--away-y', `${(landing - above) / scale + y - height}px`);
    let stopped = false;
    const moves = drawing
      .getAnimations({ subtree: true })
      .filter((animation) => animation instanceof CSSTransition);
    void Promise.allSettled(moves.map(({ finished }) => finished)).then(() => {
      if (!stopped) {
        gone();
      }
    });
    return () => {
      stopped = true;
    };
  }, [leaving, chosen, stack]);

  function press(event: MouseEvent, { id, href }: Layer): void {
    const known = wasChosen.current;
    wasChosen.current = true;
    if (!isPlain(event)) {
      return;
    }
    if (known && href !== undefined) {
      onOpen(event, id);
      return;
    }
    event.preventDefault();
    onChoose(id);
  }

  function link(plate: Layer, level: number, className: string | undefined, drawing: ReactNode) {
    const { id, name, note, href } = plate;
    const lit = cited === undefined ? id === chosen : cited.includes(id);
    return (
      <Link
        key={id}
        href={href ?? `#projects-${id}`}
        prefetch={false}
        className={className}
        aria-label={`${name}, ${note}`}
        aria-current={id === chosen ? 'true' : undefined}
        data-level={level}
        data-planned={flag(href === undefined)}
        data-lit={flag(lit)}
        data-under={flag(cited === undefined && openAt === top && level < top)}
        data-raised={flag(cited === undefined && level > openAt)}
        data-sunk={flag(level < openAt)}
        onPointerDown={({ pointerType }) => {
          wasChosen.current = cited === undefined && (pointerType !== 'touch' || id === chosen);
        }}
        onPointerEnter={(event: PointerEvent) => {
          if (!leaving && cited === undefined && event.pointerType !== 'touch') {
            onChoose(id);
          }
        }}
        onFocus={({ currentTarget }) => {
          if (!leaving && currentTarget.matches(':focus-visible')) {
            onChoose(id);
          }
        }}
        onClick={(event) => press(event, plate)}
      >
        <g className={styles.lift}>{drawing}</g>
      </Link>
    );
  }

  return (
    <nav aria-label={label} className={styles.holder}>
      <svg
        ref={svg}
        className={styles.stack}
        viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
        role="presentation"
        data-across={floor.across}
        data-leaving={flag(leaving)}
      >
        {plates.map((plate, level) => {
          const slab = plateAt(level);
          return [
            link(
              plate,
              level,
              styles.layer,
              <>
                <Faces slab={slab} thickness={thicknessAt(level)} />
                <text className={styles.name} transform={lyingAt(...plateNameOn(slab))}>
                  {plate.name}
                </text>{' '}
                <text className={styles.note} transform={climbingAt(...plateNoteOn(slab))}>
                  {plate.note}
                </text>
              </>
            ),
            <g
              key={`${plate.id}-posts`}
              className={styles.posts}
              data-stretched={flag(cited === undefined && level === openAt)}
              data-raised={flag(cited === undefined && level > openAt)}
            >
              {postsOn(slab).map((post) => (
                <path key={post} className={styles.post} d={post} />
              ))}
            </g>,
          ];
        })}
        {tiles
          .map((tile, index) => {
            const slab = tileAt(floor, index, top);
            return link(
              tile,
              top,
              `${styles.layer} ${styles.tile}`,
              <>
                <Faces slab={slab} thickness={thicknessAt(top)} />
                <g transform={lyingAt(...onTile(slab, floor.logo), floor.logo.scale)}>
                  <path
                    className={styles.logo}
                    transform="translate(-4 -4)"
                    d={tile.logo.path}
                    fillRule={tile.logo.fillRule}
                  />
                </g>
                {floor.name === undefined ? null : (
                  <text
                    className={styles.tileName}
                    fontSize={floor.name.size}
                    transform={lyingAt(...onTile(slab, floor.name))}
                  >
                    {tile.name}
                  </text>
                )}
              </>
            );
          })
          .toReversed()}
      </svg>
    </nav>
  );
}
