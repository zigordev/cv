import type {
  Attributes,
  Meter,
  MetricOptions,
  ObservableCallback,
  ObservableGauge,
  ObservableResult,
} from '@opentelemetry/api';
import { describe, expect, it } from 'vitest';
import { observeBudget } from './budget.ts';

function standInMeter() {
  const callbacks = new Set<ObservableCallback>();
  const gauges: { name: string; options: MetricOptions | undefined }[] = [];
  const meter = {
    createObservableGauge(name: string, options?: MetricOptions): ObservableGauge {
      gauges.push({ name, options });
      return {
        addCallback: (callback: ObservableCallback) => {
          callbacks.add(callback);
        },
        removeCallback: (callback: ObservableCallback) => {
          callbacks.delete(callback);
        },
      };
    },
  } as unknown as Meter;
  const read = async (): Promise<{ value: number; attributes: Attributes | undefined }[]> => {
    const values: { value: number; attributes: Attributes | undefined }[] = [];
    const result: ObservableResult = {
      observe: (value: number, attributes?: Attributes) => {
        values.push({ value, attributes });
      },
    };
    await Promise.all([...callbacks].map((callback) => callback(result)));
    return values;
  };
  return { meter, gauges, callbacks, read };
}

function spendingOf(byMonth: Readonly<Record<string, number>>) {
  const asked: string[] = [];
  return {
    asked,
    spending: {
      spentIn: (month: string) => {
        asked.push(month);
        return Promise.resolve(byMonth[month] ?? 0);
      },
    },
  };
}

const december = () => new Date('2026-12-26T17:00:00Z');

describe("the share of Ask's monthly budget that is spent", () => {
  it('is one gauge, named for the platform alert that reads every budget, with no unit', () => {
    const { meter, gauges } = standInMeter();
    observeBudget(meter, {
      spending: spendingOf({}).spending,
      monthlyBudgetUsd: 5,
      now: december,
    });

    expect(gauges).toEqual([
      {
        name: 'cv.ask.budget_spent',
        options: {
          description:
            "The share of this month's budget for Ask that is spent, from 0 when nothing is spent to 1 once Ask stops answering",
        },
      },
    ]);
  });

  it("reads what the month's row of spending holds, divided by the budget, as the budget ask", async () => {
    const { meter, read } = standInMeter();
    observeBudget(meter, {
      spending: spendingOf({ '2026-12': 4.25 }).spending,
      monthlyBudgetUsd: 5,
      now: december,
    });

    expect(await read()).toEqual([{ value: 0.85, attributes: { budget: 'ask' } }]);
  });

  it('reads 0 in a month that has spent nothing yet', async () => {
    const { meter, read } = standInMeter();
    observeBudget(meter, {
      spending: spendingOf({ '2026-11': 5 }).spending,
      monthlyBudgetUsd: 5,
      now: december,
    });

    expect(await read()).toEqual([{ value: 0, attributes: { budget: 'ask' } }]);
  });

  it('reads more than 1 when the last answer took the month past its budget, because its cost is added after it', async () => {
    const { meter, read } = standInMeter();
    observeBudget(meter, {
      spending: spendingOf({ '2026-12': 5.1 }).spending,
      monthlyBudgetUsd: 5,
      now: december,
    });

    expect(await read()).toEqual([{ value: 1.02, attributes: { budget: 'ask' } }]);
  });

  it('asks for the calendar month of each reading, in UTC, as the budget counts it', async () => {
    const { meter, read } = standInMeter();
    const { spending, asked } = spendingOf({});
    let now = new Date('2027-01-31T23:30:00-02:00');
    observeBudget(meter, { spending, monthlyBudgetUsd: 5, now: () => now });

    await read();
    now = new Date('2027-02-28T23:59:59Z');
    await read();

    expect(asked).toEqual(['2027-02', '2027-02']);
  });

  it('stops reading once the app closes', async () => {
    const { meter, callbacks, read } = standInMeter();
    const stop = observeBudget(meter, {
      spending: spendingOf({ '2026-12': 1 }).spending,
      monthlyBudgetUsd: 5,
      now: december,
    });

    stop();

    expect(callbacks.size).toBe(0);
    expect(await read()).toEqual([]);
  });
});
