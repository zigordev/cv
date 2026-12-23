import Anthropic from '@anthropic-ai/sdk';
import type {
  BetaMessage,
  MessageCreateParamsNonStreaming,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { ProblemError } from '@zigordev/api';
import type { Config } from '../../config.ts';
import type { PageLanguage } from '../contact-messages/schemas.ts';
import { readAnswer } from './answer.ts';
import { corpusIn, documentOf } from './corpus.ts';
import { type Spend, spendOf } from './pricing.ts';
import { systemPrompt } from './prompt.ts';
import { monthOf, type Spending } from './repository.ts';
import type { Question, QuestionAnswer, Refusal } from './schemas.ts';

export type AskClaude = (request: MessageCreateParamsNonStreaming) => Promise<BetaMessage>;

export interface AskSettings {
  readonly model: string;
  readonly effort: Config['ASK_EFFORT'];
  readonly monthlyBudgetUsd: number;
}

export interface QuestionsSettings extends AskSettings {
  readonly claude: AskClaude | undefined;
  readonly isOn: () => Promise<boolean>;
  readonly spending: Spending;
  readonly now: () => Date;
}

export type Outcome =
  'answered' | Refusal | 'incomplete' | 'failed' | 'budget_spent' | 'unavailable';

export const outcomes: readonly Outcome[] = [
  'answered',
  'not_in_cv',
  'contact',
  'speculation',
  'off_topic',
  'incomplete',
  'failed',
  'budget_spent',
  'unavailable',
];

export interface Report {
  readonly outcome: Outcome;
  readonly language: PageLanguage;
  readonly model?: string;
  readonly spend?: Spend;
  readonly monthUsd?: number;
  readonly citations?: number;
  readonly stopReason?: string;
  readonly failure?: string;
  readonly status?: number;
}

export type Recorder = (report: Report) => void;

export const fallbackBeta = 'server-side-fallback-2026-07-01';

export const maxTokens = 2048;

const modelsWithFallbacks = new Set([
  'claude-fable-5-2',
  'claude-fable-5-1',
  'claude-opus-5-6',
  'claude-opus-5-5',
  'claude-opus-5',
  'claude-sonnet-5-6',
  'claude-sonnet-5-5',
]);

export function requestFor(
  question: Question,
  settings: Pick<AskSettings, 'model' | 'effort'>
): MessageCreateParamsNonStreaming {
  const fallbacks = modelsWithFallbacks.has(settings.model)
    ? { betas: [fallbackBeta], fallbacks: 'default' as const }
    : {};
  return {
    model: settings.model,
    max_tokens: maxTokens,
    system: systemPrompt,
    output_config: { effort: settings.effort },
    ...fallbacks,
    messages: [
      {
        role: 'user',
        content: [
          documentOf(corpusIn(question.language)),
          { type: 'text', text: question.question },
        ],
      },
    ],
  };
}

export function nextMonthOf(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}

function unavailable(): ProblemError {
  return new ProblemError({
    status: 503,
    code: 'question.unavailable',
    detail: 'Ask is switched off. The search and the contact form still work.',
  });
}

function budgetSpent(now: Date): ProblemError {
  const resumes = nextMonthOf(now);
  const day = resumes.toISOString().slice(0, 10);
  const seconds = Math.max(1, Math.ceil((resumes.getTime() - now.getTime()) / 1000));
  return new ProblemError({
    status: 429,
    code: 'question.budget_spent',
    detail: `Ask has spent this month's budget, and answers again from ${day}. The search and the contact form still work.`,
    params: { resumesOn: day },
    headers: { 'retry-after': String(seconds) },
  });
}

function upstreamFailed(): ProblemError {
  return new ProblemError({
    status: 502,
    code: 'question.upstream_failed',
    detail: 'Claude could not answer just now. Try again in a minute.',
  });
}

function incomplete(): ProblemError {
  return new ProblemError({
    status: 502,
    code: 'question.incomplete',
    detail: "Claude's answer was cut short. Try asking in fewer words.",
  });
}

export function failureOf(error: unknown): { readonly failure: string; readonly status?: number } {
  if (error instanceof Anthropic.APIError) {
    const failure = error.constructor.name;
    return error.status === undefined ? { failure } : { failure, status: error.status };
  }
  return { failure: error instanceof Error ? error.name : 'unknown' };
}

export function questionsService(settings: QuestionsSettings) {
  return {
    async answer(question: Question, record: Recorder): Promise<QuestionAnswer> {
      const { language } = question;
      const claude = settings.claude;
      if (claude === undefined || !(await settings.isOn())) {
        record({ outcome: 'unavailable', language });
        throw unavailable();
      }
      const now = settings.now();
      const month = monthOf(now);
      const spent = await settings.spending.spentIn(month);
      if (spent >= settings.monthlyBudgetUsd) {
        record({ outcome: 'budget_spent', language, monthUsd: spent });
        throw budgetSpent(now);
      }
      let message: BetaMessage;
      try {
        message = await claude(requestFor(question, settings));
      } catch (error) {
        record({ outcome: 'failed', language, model: settings.model, ...failureOf(error) });
        throw upstreamFailed();
      }
      const spend = spendOf(message);
      const monthUsd = await settings.spending.add(month, spend);
      const reading = readAnswer(message, corpusIn(language));
      const used = { language, model: message.model, spend, monthUsd };
      if (reading.outcome === 'incomplete') {
        record({ outcome: 'incomplete', stopReason: reading.stopReason, ...used });
        throw incomplete();
      }
      if (reading.outcome === 'refused') {
        record({ outcome: reading.refusal, ...used });
        return { outcome: 'refused', refusal: reading.refusal };
      }
      record({ outcome: 'answered', citations: reading.sources.length, ...used });
      return { outcome: 'answered', answer: reading.answer, sources: [...reading.sources] };
    },
  };
}
