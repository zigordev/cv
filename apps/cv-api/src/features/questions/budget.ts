import type { Meter, ObservableResult } from '@opentelemetry/api';
import { monthOf, type Spending } from './repository.ts';

export interface BudgetOptions {
  readonly spending: Pick<Spending, 'spentIn'>;
  readonly monthlyBudgetUsd: number;
  readonly now: () => Date;
}

export function observeBudget(meter: Meter, options: BudgetOptions): () => void {
  const gauge = meter.createObservableGauge('cv.ask.budget_spent', {
    description:
      "The share of this month's budget for Ask that is spent, from 0 when nothing is spent to 1 once Ask stops answering",
  });
  const observe = async (result: ObservableResult): Promise<void> => {
    const spent = await options.spending.spentIn(monthOf(options.now()));
    result.observe(spent / options.monthlyBudgetUsd, { budget: 'ask' });
  };
  gauge.addCallback(observe);
  return () => {
    gauge.removeCallback(observe);
  };
}
