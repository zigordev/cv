import type { NativeTokens } from '@zigordev/tokens/native';
import type { CSSProperties } from 'react';
import { lyingAt, type Slab, sideOf, slope, spotAt, topOf } from './isometry.ts';
import {
  frameOf,
  type Layer,
  levelOf,
  onTile,
  type Point,
  plateAt,
  plateNameOn,
  plateNoteOn,
  postsOn,
  rise,
  stackOf,
  thicknessAt,
  tileAt,
} from './stack.ts';

const liftOfAChosenTile = 10;

const baseline = 0.885;

const planes = {
  lying: { side: 1, transform: `rotate(30deg) skewX(-30deg) scaleY(${slope})` },
  climbing: { side: -1, transform: `rotate(-30deg) skewX(30deg) scaleY(${slope})` },
} as const;

export interface StackPictureProps {
  readonly layers: readonly Layer[];
  readonly chosen: string;
  readonly width: number;
  readonly theme: NativeTokens;
  readonly style?: CSSProperties;
}

interface Words {
  readonly text: string;
  readonly at: Point;
  readonly plane: keyof typeof planes;
  readonly size: number;
  readonly weight: number;
  readonly color: string;
}

export function StackPicture({ layers, chosen, width, theme, style }: StackPictureProps) {
  const stack = stackOf(layers);
  const { plates, tiles, floor } = stack;
  const top = plates.length;
  const openAt = levelOf(stack, chosen);
  const frame = frameOf(stack);
  const scale = width / frame.width;
  const ink = theme['color-fg-default'];
  const page = theme['color-bg-page'];
  const lit = theme['color-accent-solid'];
  const onLit = theme['color-accent-on'];
  const liftOf = (level: number) => (level > openAt ? rise : 0);

  const plateSlabs = plates.map((_, level) => plateAt(level, liftOf(level)));
  const tileSlabs = tiles.map(({ id }, index) =>
    tileAt(floor, index, top, liftOf(top) + (id === chosen ? liftOfAChosenTile : 0))
  );

  const facesOf = ({ id, href }: Layer, slab: Slab, level: number) => {
    const isLit = id === chosen;
    const planned = href === undefined;
    const ground = openAt === top && level < top ? theme['color-accent-soft'] : page;
    const side = planned ? page : theme['color-bg-pressed'];
    const line = {
      strokeWidth: 1.15,
      strokeLinejoin: 'round' as const,
      strokeDasharray: planned && !isLit ? '4 3.5' : undefined,
    };
    return [
      <path
        key={`${id}-side`}
        d={sideOf(slab, thicknessAt(level))}
        fill={isLit ? theme['color-accent-text'] : side}
        stroke={isLit ? theme['color-accent-text'] : ink}
        {...line}
      />,
      <path
        key={`${id}-top`}
        d={topOf(slab)}
        fill={isLit ? lit : ground}
        stroke={isLit ? lit : ink}
        {...line}
      />,
    ];
  };

  const words: readonly Words[] = [
    ...plates.flatMap(({ id, name, note }, level): Words[] => {
      const slab = plateSlabs[level] ?? plateAt(level);
      const isLit = id === chosen;
      return [
        {
          text: name,
          at: plateNameOn(slab),
          plane: 'lying',
          size: 27,
          weight: 700,
          color: isLit ? onLit : ink,
        },
        {
          text: note,
          at: plateNoteOn(slab),
          plane: 'climbing',
          size: 16,
          weight: 400,
          color: isLit ? onLit : theme['color-fg-muted'],
        },
      ];
    }),
    ...tiles.flatMap(({ id, name }, index): Words[] =>
      floor.name === undefined
        ? []
        : [
            {
              text: name,
              at: onTile(tileSlabs[index] ?? tileAt(floor, index, top), floor.name),
              plane: 'lying',
              size: floor.name.size,
              weight: 600,
              color: id === chosen ? onLit : ink,
            },
          ]
    ),
  ];

  return (
    <div style={{ ...style, display: 'flex', width, height: frame.height * scale }}>
      <svg
        width={width}
        height={frame.height * scale}
        viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
        aria-hidden="true"
      >
        {plates.map((plate, level) => {
          const slab = plateSlabs[level] ?? plateAt(level);
          return [
            ...facesOf(plate, slab, level),
            ...postsOn(slab, level === openAt ? rise : 0).map((post) => (
              <path
                key={post}
                d={post}
                fill="none"
                stroke={theme['color-border-field']}
                strokeWidth={1}
                strokeDasharray="2 4"
              />
            )),
          ];
        })}
        {tiles
          .map((tile, index) => {
            const slab = tileSlabs[index] ?? tileAt(floor, index, top);
            return [
              ...facesOf(tile, slab, top),
              <g
                key={`${tile.id}-logo`}
                transform={lyingAt(...onTile(slab, floor.logo), floor.logo.scale)}
              >
                <path
                  transform="translate(-4 -4)"
                  d={tile.logo.path}
                  fill={tile.id === chosen ? onLit : ink}
                  fillRule={tile.logo.fillRule}
                />
              </g>,
            ];
          })
          .toReversed()}
      </svg>
      {words.map(({ text, at, plane, size, weight, color }) => {
        const { side, transform } = planes[plane];
        const fontSize = size * scale;
        const [x, y] = spotAt(...at);
        return (
          <div
            key={text}
            style={{
              position: 'absolute',
              left: (x - frame.x) * scale + side * slope * baseline * fontSize,
              top: (y - frame.y) * scale - (baseline * fontSize) / 2,
              display: 'flex',
              color,
              fontSize,
              fontWeight: weight,
              letterSpacing: -0.02 * fontSize,
              lineHeight: 1,
              transform,
              transformOrigin: 'top left',
              whiteSpace: 'nowrap',
            }}
          >
            {text}
          </div>
        );
      })}
    </div>
  );
}
