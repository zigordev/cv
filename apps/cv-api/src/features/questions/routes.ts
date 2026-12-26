import { metrics } from '@opentelemetry/api';
import { type ApiPlugin, limitEachCaller, problemResponses, problemSchema } from '@zigordev/api';
import type { Database } from '@zigordev/events';
import { createCounterAtZero } from '@zigordev/otel';
import type { FastifyBaseLogger } from 'fastify';
import { observeBudget } from './budget.ts';
import { spendingIn } from './repository.ts';
import { questionAnswer, questionBody } from './schemas.ts';
import {
  type AskClaude,
  type AskSettings,
  type Outcome,
  outcomes,
  questionsService,
  type Report,
} from './service.ts';

export interface QuestionsOptions extends AskSettings {
  readonly db: Database;
  readonly service: string;
  readonly claude: AskClaude | undefined;
  readonly isOn: () => Promise<boolean>;
  readonly now?: () => Date;
}

export const questionLimits = {
  hourly: { max: 6, windowMs: 3_600_000 },
  daily: { max: 15, windowMs: 86_400_000 },
} as const;

export const askFlag = 'cv-ask';

const tokenTypes = ['input', 'output', 'cache_read', 'cache_write'] as const;

const events: Readonly<Record<Outcome, string>> = {
  answered: 'question.answered',
  not_in_cv: 'question.refused',
  contact: 'question.refused',
  speculation: 'question.refused',
  off_topic: 'question.refused',
  incomplete: 'question.incomplete',
  failed: 'question.failed',
  budget_spent: 'question.budget_spent',
  unavailable: 'question.unavailable',
};

function rounded(usd: number | undefined): number | undefined {
  return usd === undefined ? undefined : Math.round(usd * 1_000_000) / 1_000_000;
}

function fieldsOf(report: Report, budgetUsd: number): Record<string, unknown> {
  const isRefusal = events[report.outcome] === 'question.refused';
  const fields: Record<string, unknown> = {
    event: events[report.outcome],
    outcome: isRefusal ? 'refused' : report.outcome,
    refusal: isRefusal ? report.outcome : undefined,
    language: report.language,
    model: report.model,
    fallback: report.spend?.fallback,
    citations: report.citations,
    stopReason: report.stopReason,
    failure: report.failure,
    status: report.status,
    inputTokens: report.spend?.tokens.input,
    outputTokens: report.spend?.tokens.output,
    cacheReadTokens: report.spend?.tokens.cacheRead,
    cacheWriteTokens: report.spend?.tokens.cacheWrite,
    costUsd: rounded(report.spend?.costUsd),
    monthUsd: rounded(report.monthUsd),
    budgetUsd,
  };
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
}

function levelOf(report: Report): 'info' | 'warn' | 'error' | undefined {
  if (report.outcome === 'unavailable') {
    return undefined;
  }
  if (report.outcome === 'failed') {
    const ours = report.status !== undefined && [400, 401, 403, 404].includes(report.status);
    return ours ? 'error' : 'warn';
  }
  return report.outcome === 'incomplete' || report.outcome === 'budget_spent' ? 'warn' : 'info';
}

function write(log: FastifyBaseLogger, report: Report, budgetUsd: number): void {
  const level = levelOf(report);
  if (level !== undefined) {
    log[level](fieldsOf(report, budgetUsd));
  }
}

export const questions: ApiPlugin<QuestionsOptions> = async (app, options) => {
  const spending = spendingIn(options.db);
  const now = options.now ?? (() => new Date());
  const service = questionsService({
    model: options.model,
    effort: options.effort,
    monthlyBudgetUsd: options.monthlyBudgetUsd,
    claude: options.claude,
    isOn: options.isOn,
    spending,
    now,
  });
  const meter = metrics.getMeter(options.service);
  const stopObservingBudget = observeBudget(meter, {
    spending,
    monthlyBudgetUsd: options.monthlyBudgetUsd,
    now,
  });
  app.addHook('onClose', (_instance, done) => {
    stopObservingBudget();
    done();
  });
  const asked = createCounterAtZero(
    meter,
    'cv.ask.questions',
    {
      description:
        "Questions that visitors asked Claude about the CV, by what came of them: an answer, a refusal and why, or no answer, because Claude failed, the month's budget is spent or Ask is switched off",
      unit: '{question}',
    },
    outcomes.map((outcome) => ({ outcome }))
  );
  const cost = createCounterAtZero(meter, 'cv.ask.cost', {
    description: "What Claude's answers cost, at Anthropic's prices",
    unit: 'USD',
  });
  const tokens = createCounterAtZero(
    meter,
    'cv.ask.tokens',
    { description: 'Tokens that Claude read and wrote for the answers', unit: '{token}' },
    tokenTypes.map((type) => ({ type }))
  );

  function record(log: FastifyBaseLogger, report: Report): void {
    asked.add(1, { outcome: report.outcome });
    if (report.spend !== undefined) {
      cost.add(report.spend.costUsd);
      tokens.add(report.spend.tokens.input, { type: 'input' });
      tokens.add(report.spend.tokens.output, { type: 'output' });
      tokens.add(report.spend.tokens.cacheRead, { type: 'cache_read' });
      tokens.add(report.spend.tokens.cacheWrite, { type: 'cache_write' });
    }
    write(log, report, options.monthlyBudgetUsd);
  }

  app.post(
    '',
    {
      config: { public: true },
      bodyLimit: 4096,
      preHandler: [
        limitEachCaller(app, questionLimits.hourly),
        limitEachCaller(app, questionLimits.daily),
      ],
      schema: {
        summary: 'Ask Claude a question about the CV',
        description:
          "Claude, an AI by Anthropic, answers from the CV alone, in the question's language, and cites the parts it used, or says why it will not answer. The question is never stored or logged. Each visitor may ask six an hour and fifteen a day, and Ask stops for the rest of the month once its budget is spent.",
        tags: ['questions'],
        operationId: 'askQuestion',
        body: questionBody,
        response: {
          200: questionAnswer,
          ...problemResponses(400, 429),
          502: problemSchema.describe(
            'Claude failed, or its answer was cut short. Asking again may work.'
          ),
          503: problemSchema.describe('Ask is switched off.'),
        },
      },
    },
    async (request) => service.answer(request.body, (report) => record(request.log, report))
  );
};
