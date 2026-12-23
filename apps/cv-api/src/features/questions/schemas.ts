import * as z from 'zod';
import { pageLanguages } from '../contact-messages/schemas.ts';

const textWithLineBreaks = /^(?:[\t\n\r]|\P{Cc})*$/u;

export const questionLimit = 500;

export const refusals = ['not_in_cv', 'contact', 'speculation', 'off_topic'] as const;

export type Refusal = (typeof refusals)[number];

export const questionBody = z.strictObject({
  question: z
    .string()
    .trim()
    .min(1)
    .max(questionLimit)
    .regex(
      textWithLineBreaks,
      'must not contain control characters other than tabs and line breaks'
    ),
  language: z.enum(pageLanguages),
});

export type Question = z.output<typeof questionBody>;

export const answerSource = z.object({
  label: z.string().describe('The part of the CV, as its page names it'),
  path: z.string().describe("The part's address on the site, in the question's page language"),
});

export type AnswerSource = z.output<typeof answerSource>;

export const questionAnswer = z.discriminatedUnion('outcome', [
  z.object({
    outcome: z.literal('answered'),
    answer: z.string().describe("Claude's answer, from the CV alone"),
    sources: z.array(answerSource).min(1).describe('The parts of the CV that the answer cites'),
  }),
  z.object({
    outcome: z.literal('refused'),
    refusal: z
      .enum(refusals)
      .describe(
        'Why there is no answer: the CV does not say, a contact detail was asked for, only the owner could say, or the question is not about the CV'
      ),
  }),
]);

export type QuestionAnswer = z.output<typeof questionAnswer>;
