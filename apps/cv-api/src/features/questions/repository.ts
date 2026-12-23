import type { Database } from '@zigordev/events';
import { eq, sql } from 'drizzle-orm';
import { askSpending } from '../../db/schema.ts';
import type { Spend } from './pricing.ts';

export interface Spending {
  spentIn(month: string): Promise<number>;
  add(month: string, spend: Spend): Promise<number>;
}

export function monthOf(date: Date): string {
  return date.toISOString().slice(0, 7);
}

export function spendingIn(db: Database): Spending {
  return {
    async spentIn(month) {
      const [row] = await db
        .select({ costUsd: askSpending.costUsd })
        .from(askSpending)
        .where(eq(askSpending.month, month));
      return row?.costUsd ?? 0;
    },
    async add(month, spend) {
      const [row] = await db
        .insert(askSpending)
        .values({
          month,
          questions: 1,
          costUsd: spend.costUsd,
          inputTokens: spend.tokens.input,
          outputTokens: spend.tokens.output,
          cacheReadTokens: spend.tokens.cacheRead,
          cacheWriteTokens: spend.tokens.cacheWrite,
        })
        .onConflictDoUpdate({
          target: askSpending.month,
          set: {
            questions: sql`${askSpending.questions} + 1`,
            costUsd: sql`${askSpending.costUsd} + excluded.cost_usd`,
            inputTokens: sql`${askSpending.inputTokens} + excluded.input_tokens`,
            outputTokens: sql`${askSpending.outputTokens} + excluded.output_tokens`,
            cacheReadTokens: sql`${askSpending.cacheReadTokens} + excluded.cache_read_tokens`,
            cacheWriteTokens: sql`${askSpending.cacheWriteTokens} + excluded.cache_write_tokens`,
            updatedAt: sql`now()`,
          },
        })
        .returning({ costUsd: askSpending.costUsd });
      return row?.costUsd ?? spend.costUsd;
    },
  };
}
