import { bigint, integer, numeric, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export { eventsOutbox, handledEvents } from '@zigordev/events';

export const askSpending = pgTable('ask_spending', {
  month: text().primaryKey(),
  questions: integer().notNull().default(0),
  costUsd: numeric({ precision: 12, scale: 6, mode: 'number' }).notNull().default(0),
  inputTokens: bigint({ mode: 'number' }).notNull().default(0),
  outputTokens: bigint({ mode: 'number' }).notNull().default(0),
  cacheReadTokens: bigint({ mode: 'number' }).notNull().default(0),
  cacheWriteTokens: bigint({ mode: 'number' }).notNull().default(0),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
