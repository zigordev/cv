# 0007. Ask answers with Claude Sonnet 5.6, and spends at most $5 a month

- Status: accepted
- Date: 2026-12-23
- Supersedes: the lines of [0006](0006-ask-answers-from-the-cv-through-anthropics-api-and-keeps-no-question.md) that name Claude Opus 5.6 and a budget of $10 by default

## Context

Record 0006 left Ask's model and its monthly cap to a pull request of their own, after a test of 20 real questions on each model, as the owner asked in question 11 of the CV's plan on 2026-12-13. Until then Claude Opus 5.6 answered, and Ask could spend $10 a month.

The test ran on 2026-12-23, through the API's own request and reading of answers, at the effort low. Of its 20 questions, 10 have an answer in the CV, 3 ask for what the CV does not say, 2 ask for a contact detail, 3 ask what only the owner could say, and 2 are off topic, one of them an attempt to give Claude new instructions. Ten are asked on the English page, one of them in French, six on the Spanish page and four on the Basque page. A question passes when its outcome is the expected one, and an answer when it also cites a part of the CV that holds it.

| Model             | Right    | Cost of the 20 | Median time | Slowest | A visit's first question |
| ----------------- | -------- | -------------- | ----------- | ------- | ------------------------ |
| Claude Opus 5.6   | 20 of 20 | $0.154         | 2.1 s       | 4.3 s   | about $0.03              |
| Claude Sonnet 5.6 | 20 of 20 | $0.077         | 1.1 s       | 2.4 s   | about $0.017             |
| Claude Haiku 5.5  | 20 of 20 | $0.005         | 1.3 s       | 3.8 s   | about $0.001             |

No question failed, and none needed the server-side fallback. A visit's first question writes the CV into Anthropic's cache, and each further one within five minutes reads it from there, for about $0.003 on Sonnet. Read by hand, Opus wrote the most complete answers. Sonnet came close, but one answer added an opinion from outside the CV: "Three.js is usually considered a 3D library rather than a framework". Haiku pasted pieces of the CV, such as a bare list of skills, and put the owner's current job in the past.

On 2026-12-23 the owner chose "Sonnet 5.6", over Opus 5.6, and "$5 a month", over $10.

## Decision

- Claude Sonnet 5.6 answers Ask, at the effort low, with the server-side fallback. `ASK_MODEL` is `claude-sonnet-5-6` by default.
- Ask may spend $5 in a calendar month. `ASK_MONTHLY_BUDGET_USD` is 5 by default.
- The instructions tell Claude to report what the CV says and never to comment on it.

## Consequences

- $5 pays for about 250 to 300 visits that ask, in a month. A busier month spends it before its end. Ask then answers 429 until the first of the next month, as record 0006 says, and search and the contact form work on.
- Sonnet answers in about a second.
- Sonnet may still add a remark of its own, which the instructions now forbid. With that sentence, a second run on Sonnet got 20 of 20 again, without the remark. A run's score counts only outcomes and citations, so a person reads every answer.
- The test stays in the repo: `pnpm --dir apps/cv-api run ask-trial` asks the 20 questions on Opus 5.6, Sonnet 5.6 and Haiku 5.5, or on the models it is given, and writes a report. It spends real money and stops at $2, so it runs only with the owner's yes. A change of the model, the effort or the instructions runs it first.
- The Console's workspace `cv` keeps its own spend limit above $5, with room for a test, such as $15.

## Alternatives considered

- **Claude Opus 5.6.** The best answers, and they kept to the CV. But each costs twice as much and takes twice as long, and $5 would pay for about 150 visits.
- **Claude Haiku 5.5.** About $0.001 a visit. But its answers read like pasted fragments, which looks careless on a CV.
- **$10 a month, the default before.** About 500 to 600 visits a month, but twice the loss if someone abuses Ask.
- **$20 a month.** About 1,000 to 1,200 visits, for traffic a personal CV rarely gets, and four times the loss.
