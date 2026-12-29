'use client';

import { Button, type FlowMapFlow, type FlowMapPiece, type FlowMapPlace, Icon } from '@zigordev/ui';
import { type ReactNode, useMemo, useState } from 'react';
import { climbingAt, short, sideOf, topOf, widthOf } from './isometry.ts';
import styles from './open-layer.module.css';
import { headOf, lineOf, slabOf, thickness } from './plan.ts';
import { StepPlate } from './step-plate.tsx';
import { type Box, boxOf, gridOf, islandsOf, waysOf } from './ways.ts';

const longName = 13;

export interface OpenLayerProps {
  readonly label: string;
  readonly pieces: readonly FlowMapPiece[];
  readonly places: readonly FlowMapPlace[];
  readonly rows: readonly string[];
  readonly flows: readonly [FlowMapFlow, ...FlowMapFlow[]];
  readonly children: ReactNode;
}

interface Pointing {
  readonly pointed: string | undefined;
  readonly onPoint: (piece: string | undefined) => void;
}

interface PlanProps extends Pointing, Omit<OpenLayerProps, 'label' | 'children'> {
  readonly flow: FlowMapFlow;
}

function flag(is: boolean): '' | undefined {
  return is ? '' : undefined;
}

function depthOf({ x, y }: Box): number {
  return y - x;
}

function Plan({ pieces, places, rows, flows, flow, pointed, onPoint }: PlanProps) {
  const { grid, islands, routes } = useMemo(() => {
    const laid = gridOf(rows);
    const found = new Map(flows.map(({ id, steps }) => [id, waysOf(laid, places, steps)]));
    return {
      grid: laid,
      routes: found,
      islands: islandsOf(laid, places, [...found.values()].flat(2)).toSorted(
        (a, b) => depthOf(a.box) - depthOf(b.box)
      ),
    };
  }, [places, rows, flows]);
  const across = grid.width;
  const ways = routes.get(flow.id) ?? [];
  const width = widthOf(grid.width, grid.height);
  const left = -widthOf(grid.width, 0);
  const tall = (grid.width + grid.height) / 2;
  const back = pieces.toSorted((a, b) => depthOf(boxOf(grid, a.id)) - depthOf(boxOf(grid, b.id)));

  return (
    <svg
      className={styles.plan}
      viewBox={`${short(left - 1)} ${-thickness - 6} ${short(width + 2)} ${short(tall + thickness + 19)}`}
      aria-hidden="true"
    >
      {islands.map(({ name, box, signAt }) => {
        const slab = slabOf(box, across, 14, 0);
        return (
          <g key={name}>
            <path className={styles.under} d={sideOf(slab, 11)} />
            <path className={styles.ground} d={topOf(slab)} />
            <text
              className={styles.sign}
              transform={climbingAt(box.y + box.height - 12, across - signAt, 0)}
            >
              {name}
            </text>
          </g>
        );
      })}
      <g key={flow.id} className={styles.route}>
        {ways.flat().map((way) => (
          <path key={lineOf(way, across)} className={styles.casing} d={lineOf(way, across)} />
        ))}
        <g>
          {flow.steps.map(({ piece }, index) => (
            <g key={piece} className={styles.leg}>
              {(ways[index] ?? []).map((way) => (
                <g key={lineOf(way, across)}>
                  <path className={styles.way} pathLength="1" d={lineOf(way, across)} />
                  <path className={styles.head} d={headOf(way, across)} />
                  <path className={styles.pulse} pathLength="1" d={lineOf(way, across)} />
                </g>
              ))}
            </g>
          ))}
        </g>
      </g>
      {back.map(({ id, icon, name }) => {
        const box = boxOf(grid, id);
        const slab = slabOf(box, across, 11, thickness);
        const at = (x: number, y: number) => climbingAt(box.y + y, across - box.x - x, thickness);
        const number = flow.steps.findIndex(({ piece }) => piece === id) + 1;
        return (
          <g
            key={id}
            className={styles.piece}
            data-piece={id}
            data-lit={flag(number > 0)}
            data-now={flag(id === pointed)}
            onPointerEnter={() => onPoint(id)}
            onPointerLeave={() => onPoint(undefined)}
          >
            <g className={styles.lift}>
              <path className={styles.side} d={sideOf(slab, thickness)} />
              <path className={styles.top} d={topOf(slab)} />
              <g transform={at(12, 10)}>
                <Icon name={icon} className={styles.icon} />
              </g>
              <text
                className={styles.name}
                data-long={flag(name.length > longName)}
                transform={at(13, box.height - 15)}
              >
                {name}
              </text>
              {number > 0 ? (
                <text className={styles.number} textAnchor="end" transform={at(box.width - 13, 27)}>
                  {number}
                </text>
              ) : null}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

interface StepsProps extends Pointing {
  readonly flow: FlowMapFlow;
  readonly pieces: readonly FlowMapPiece[];
  readonly hidden: boolean;
}

function Steps({ flow, pieces, hidden, pointed, onPoint }: StepsProps) {
  return (
    <section className={styles.steps} aria-label={flow.title} hidden={hidden}>
      <ol className={styles.list}>
        {flow.steps.map(({ piece: id, text }, index) => {
          const piece = pieces.find((candidate) => candidate.id === id);
          return piece === undefined ? null : (
            <li
              key={id}
              className={styles.step}
              data-now={flag(id === pointed)}
              onPointerEnter={() => onPoint(id)}
              onPointerLeave={() => onPoint(undefined)}
            >
              <StepPlate icon={piece.icon} />
              <div className={styles.words}>
                <h3 className={styles.stepName}>
                  <span className={styles.stepNumber}>{index + 1}</span> {piece.name}
                </h3>
                <p>{text}</p>
              </div>
            </li>
          );
        })}
      </ol>
      {flow.note ? (
        <p className={styles.note}>
          <Icon name={flow.note.icon} />
          <span>{flow.note.text}</span>
        </p>
      ) : null}
    </section>
  );
}

export function OpenLayer({ label, pieces, places, rows, flows, children }: OpenLayerProps) {
  const [id, setId] = useState(flows[0].id);
  const [pointed, setPointed] = useState<string>();
  const flow = flows.find((candidate) => candidate.id === id) ?? flows[0];
  const pointing: Pointing = { pointed, onPoint: setPointed };
  return (
    <div className={styles.whole}>
      <div className={styles.opened}>
        <div className={styles.heading}>{children}</div>
        <div className={styles.map}>
          <Plan
            pieces={pieces}
            places={places}
            rows={rows}
            flows={flows}
            flow={flow}
            {...pointing}
          />
        </div>
        <div className={styles.flow}>
          <fieldset className={styles.choice} aria-label={label}>
            {flows.map((candidate) => (
              <Button
                key={candidate.id}
                className={styles.option}
                variant={candidate === flow ? 'solid' : 'ghost'}
                tone={candidate === flow ? 'accent' : 'neutral'}
                aria-pressed={candidate === flow}
                onClick={() => setId(candidate.id)}
              >
                {candidate.label}
              </Button>
            ))}
          </fieldset>
          {flows.map((candidate) => (
            <div key={candidate.id} className={styles.says} hidden={candidate !== flow}>
              <h2>{candidate.title}</h2>
              <p>{candidate.text}</p>
            </div>
          ))}
        </div>
      </div>
      {flows.map((candidate) => (
        <Steps
          key={candidate.id}
          flow={candidate}
          pieces={pieces}
          hidden={candidate !== flow}
          {...pointing}
        />
      ))}
    </div>
  );
}
