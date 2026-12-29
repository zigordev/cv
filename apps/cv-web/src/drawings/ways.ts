export type Point = readonly [x: number, y: number];

export type Way = readonly [Point, Point, ...Point[]];

type Leg = readonly [from: Point, to: Point];

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Grid {
  readonly width: number;
  readonly height: number;
  readonly boxes: ReadonlyMap<string, Box>;
  readonly lanes: { readonly x: readonly number[]; readonly y: readonly number[] };
}

export interface Place {
  readonly name: string;
  readonly pieces: readonly string[];
}

export interface Island extends Place {
  readonly box: Box;
  readonly signAt: number;
}

export interface Step {
  readonly piece: string;
  readonly after?: readonly string[] | undefined;
}

export interface Flow {
  readonly id: string;
  readonly steps: readonly Step[];
}

export interface Plan {
  readonly grid: Grid;
  readonly islands: readonly Island[];
  readonly routes: ReadonlyMap<string, readonly (readonly Way[])[]>;
}

const columns = 6;
const piece = { width: 144, height: 68 } as const;
const between = { x: 46, y: 64 } as const;
const room = { side: 14, above: 14, below: 36 } as const;
const letter = 9.1;
const indent = 16;
const besideTheMiddle = piece.width / 2 + 8;
const cornerOfAPiece = 14;

function cellsOf(rows: readonly string[]): (string | undefined)[] {
  return rows.flatMap((row) => {
    const names = row.trim().split(/\s+/);
    if (names.length !== columns) {
      throw new Error(`A row of the opened layer has ${columns} cells, unlike "${row}"`);
    }
    return names.map((name) => (name === '.' ? undefined : name));
  });
}

export function gridOf(rows: readonly string[]): Grid {
  const across = piece.width + between.x;
  const down = piece.height + between.y;
  const boxes = cellsOf(rows).flatMap((id, cell): [string, Box][] =>
    id === undefined
      ? []
      : [
          [
            id,
            {
              x: room.side + (cell % columns) * across,
              y: room.above + Math.floor(cell / columns) * down,
              ...piece,
            },
          ],
        ]
  );
  return {
    width: columns * across - between.x + 2 * room.side,
    height: rows.length * down - between.y + room.above + room.below,
    boxes: new Map(boxes),
    lanes: {
      x: Array.from(
        { length: columns - 1 },
        (_, column) => room.side + (column + 1) * across - between.x / 2
      ),
      y: Array.from(
        { length: rows.length - 1 },
        (_, row) => (row + 1) * down + (room.above + room.below - between.y) / 2
      ),
    },
  };
}

export function boxOf({ boxes }: Grid, id: string): Box {
  const box = boxes.get(id);
  if (box === undefined) {
    throw new Error(`"${id}" stands nowhere on the opened layer`);
  }
  return box;
}

function middle({ x, y, width, height }: Box): Point {
  return [x + width / 2, y + height / 2];
}

function flank(box: Box, x: number): Point {
  return [x > middle(box)[0] ? box.x + box.width : box.x, middle(box)[1]];
}

function edge(box: Box, y: number): Point {
  return [middle(box)[0], y > middle(box)[1] ? box.y + box.height : box.y];
}

function waysBetween(from: Box, to: Box, lanes: Grid['lanes']): Way[] {
  const [startX, startY] = middle(from);
  const [endX, endY] = middle(to);
  const round: Way[] = [
    ...lanes.x.map((x): Way => [flank(from, x), [x, startY], [x, endY], flank(to, x)]),
    ...lanes.y.map((y): Way => [edge(from, y), [startX, y], [endX, y], edge(to, y)]),
  ];
  if (startY === endY) {
    return [[flank(from, endX), flank(to, startX)], ...round];
  }
  if (startX === endX) {
    return [[edge(from, endY), edge(to, startY)], ...round];
  }
  return [
    [edge(from, endY), [startX, endY], flank(to, startX)],
    [flank(from, endX), [endX, startY], edge(to, startY)],
    ...round,
  ];
}

function legsOf(way: Way): readonly Leg[] {
  return way.slice(1).map((to, index): Leg => [way[index] ?? to, to]);
}

function crosses([[fromX, fromY], [toX, toY]]: Leg, box: Box): boolean {
  return (
    Math.min(fromX, toX) < box.x + box.width &&
    Math.max(fromX, toX) > box.x &&
    Math.min(fromY, toY) < box.y + box.height &&
    Math.max(fromY, toY) > box.y
  );
}

export function passes(way: Way, box: Box): boolean {
  return legsOf(way).some((leg) => crosses(leg, box));
}

function lengthOf(way: Way): number {
  return legsOf(way).reduce(
    (sum, [[fromX, fromY], [toX, toY]]) => sum + Math.abs(toX - fromX) + Math.abs(toY - fromY),
    0
  );
}

export function endOf(way: Way): readonly [before: Point, end: Point] {
  const [end, before] = way.toReversed();
  return [before ?? way[0], end ?? way[1]];
}

function frameOf(grid: Grid, pieces: readonly string[]): Box {
  const boxes = pieces.map((id) => boxOf(grid, id));
  const x = Math.min(...boxes.map((box) => box.x)) - room.side;
  const y = Math.min(...boxes.map((box) => box.y)) - room.above;
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) + room.side - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) + room.below - y,
  };
}

function wayBetween(
  grid: Grid,
  places: readonly Place[],
  drawn: readonly Way[],
  from: string,
  to: string
): Way {
  const others = [...grid.boxes].filter(([id]) => id !== from && id !== to);
  const foreign = places
    .filter(({ pieces }) => !(pieces.includes(from) || pieces.includes(to)))
    .map(({ pieces }) => frameOf(grid, pieces));
  const crossed = (way: Way) => foreign.filter((box) => passes(way, box)).length;
  const met = ([[x, y]]: Way) =>
    drawn.filter((other) => endOf(other)[1][0] === x && endOf(other)[1][1] === y).length;
  const [best] = waysBetween(boxOf(grid, from), boxOf(grid, to), grid.lanes)
    .filter((way) => !others.some(([, box]) => passes(way, box)))
    .sort(
      (a, b) =>
        crossed(a) - crossed(b) ||
        met(a) - met(b) ||
        a.length - b.length ||
        lengthOf(a) - lengthOf(b)
    );
  if (best === undefined) {
    throw new Error(`No free way leads from "${from}" to "${to}" on the opened layer`);
  }
  return best;
}

export function waysOf(grid: Grid, places: readonly Place[], steps: readonly Step[]): Way[][] {
  const pieces = steps.map((step) => step.piece);
  const drawn: Way[] = [];
  return steps.map((step, index) => {
    const ways = (step.after ?? pieces.slice(Math.max(index - 1, 0), index)).map((from) =>
      wayBetween(grid, places, drawn, from, step.piece)
    );
    drawn.push(...ways);
    return ways;
  });
}

export function nameBoxOf({ name, box, signAt }: Omit<Island, 'pieces'>): Box {
  return {
    x: signAt - 6,
    y: box.y + box.height - 32,
    width: name.length * letter + 12,
    height: 26,
  };
}

export function islandsOf(
  grid: Grid,
  places: readonly Place[],
  ways: readonly Way[]
): readonly Island[] {
  const across = piece.width + between.x;
  return places.map(({ name, pieces }) => {
    const box = frameOf(grid, pieces);
    const count = Math.round((box.width + between.x - 2 * room.side) / across);
    const crossed = (signAt: number) =>
      ways.filter((way) => passes(way, nameBoxOf({ name, box, signAt }))).length;
    const first = box.x + indent;
    const starts = Array.from({ length: count }, (_, index) => first + index * across);
    const [signAt = first] = [
      first,
      ...[...starts, ...starts.map((x) => x + besideTheMiddle)].filter(
        (x) => x + name.length * letter < box.x + box.width - 6
      ),
    ].sort((a, b) => crossed(a) - crossed(b));
    return { name, pieces, box, signAt };
  });
}

function movedTo(way: Way, leg: Leg, x: number): Way {
  const [first, second, ...others] = way;
  const moved = (point: Point): Point => (leg.includes(point) ? [x, point[1]] : point);
  return [moved(first), moved(second), ...others.map(moved)];
}

function pieceAtTheEndOf([[x, from], [, to]]: Leg, { boxes }: Grid): Box | undefined {
  return [...boxes.values()].find(
    (box) =>
      x > box.x &&
      x < box.x + box.width &&
      [box.y, box.y + box.height].some((edgeY) => edgeY === from || edgeY === to)
  );
}

function besideTheNames(way: Way, grid: Grid, islands: readonly Island[]): Way {
  const names = islands.map(nameBoxOf);
  return legsOf(way).reduce<Way>((current, leg) => {
    const [[, from], [, to]] = leg;
    const name = names.find((box) => crosses(leg, box));
    const touched = pieceAtTheEndOf(leg, grid);
    if (name === undefined || touched === undefined) {
      return current;
    }
    const free = [name.x + name.width + 2, name.x - 2].find(
      (x) =>
        x >= touched.x + cornerOfAPiece &&
        x <= touched.x + touched.width - cornerOfAPiece &&
        !names.some((box) =>
          crosses(
            [
              [x, from],
              [x, to],
            ],
            box
          )
        )
    );
    return free === undefined ? current : movedTo(current, leg, free);
  }, way);
}

export function planOf(
  rows: readonly string[],
  places: readonly Place[],
  flows: readonly Flow[]
): Plan {
  const grid = gridOf(rows);
  const straight = flows.map(({ id, steps }) => ({ id, legs: waysOf(grid, places, steps) }));
  const islands = islandsOf(
    grid,
    places,
    straight.flatMap(({ legs }) => legs.flat())
  );
  return {
    grid,
    islands,
    routes: new Map(
      straight.map(({ id, legs }) => [
        id,
        legs.map((ways) => ways.map((way) => besideTheNames(way, grid, islands))),
      ])
    ),
  };
}
