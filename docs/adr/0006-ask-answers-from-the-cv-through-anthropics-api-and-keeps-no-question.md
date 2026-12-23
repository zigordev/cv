# 0006. Ask answers from the CV through Anthropic's API, and keeps no question

- Status: accepted
- Date: 2026-12-23
- Supersedes: none

## Context

The CV before the restart of 2026-11-21 had Ask. From 2026-09-18, a visitor typed a question, and Claude answered from the CV alone, in the question's language, with links to the parts it used. A route of its Next.js app sent the CV to Anthropic's API as one document with citations, kept a monthly budget of $10 in a JSON file on a volume, and let each address ask 6 questions an hour and 15 a day.

The owner's answers set the frame:

- Question 11 of the CV's plan, answered 2026-12-13: A, keep Ask behind the flag `cv-ask`, with two spending stops, the app's monthly cap and the spend limit of a CV workspace in the Claude Console. Its answers say they come from Claude, an AI. Questions are counted, never stored. The model and the cap are chosen in a pull request of their own, after a test of 20 real questions on each model.
- 2026-12-23: Ask comes before going live, "Is something I want to have from day 1", and works as it did before: "in the legacy one I did it in a way, I want the same way".
- 2026-12-23: the basis in law for sending a question to Anthropic is legitimate interest, article 6(1)(f) of the GDPR, as for the contact form in record 0005: a visitor chooses to ask, and the question serves only its answer, with no box to tick. The owner chose it over consent, which would add a step before the first question and a record of each consent.

Four facts shaped the design:

- Traefik sends `cv.zigordev.com/api` to `cv-api`, so anyone can call its routes. If the CV's text came with the question, a caller could make Claude answer from any text, on the CV's key.
- The CV's texts live in the web app's `messages/`, and its structure in the web app's code.
- On 2026-12-23 Claude Opus 5.6 costs $4 per million input tokens, $20 per million output tokens and $0.20 per million tokens read from the cache. Anthropic keeps the API's inputs and outputs for up to 30 days and trains no model on them. When its safeguards decline a request, its server-side fallback can answer with another Claude model.
- The platform backs up each product's PostgreSQL every hour.

## Decision

- `cv-api` answers `POST /api/v1/questions`. Through `@anthropic-ai/sdk`, it sends Anthropic's API the CV of the page's language as one document with citations, the question, and instructions to answer from the document alone, in the question's language, or to name why it will not. Claude Opus 5.6 answers at the effort low, with the server-side fallback, until the 20-question test picks the model.
- The web app writes the CV's text for Ask into `apps/cv-api/src/generated/corpus.ts`, which is committed. A test fails while the copy and the texts differ.
- An answer comes with the parts of the CV it cites. An answer that cites nothing, or that holds a contact detail, is refused.
- Each visitor may ask 6 questions an hour and 15 a day. Ask may spend `ASK_MONTHLY_BUDGET_USD`, $10 by default, in a calendar month. The API adds each answer's cost, at Anthropic's prices, to that month's row of the table `ask_spending`. Once the month's spending reaches the budget, Ask answers 429 and asks Claude nothing until the first of the next month. The key belongs to a workspace `cv` in the Claude Console, whose own spend limit is the second stop.
- The key lives in Parameter Store at `/cv/ANTHROPIC_API_KEY`, which the owner stores. Without a key, or while `cv-ask` is off, the route answers 503, and the rest of the API runs on.
- No table, log line, metric or trace holds a question or an answer. They hold outcomes, tokens and costs.

## Consequences

- A visitor's question goes to Anthropic, outside the EU, and stays there for up to 30 days. The privacy page says so before `cv-ask` turns on, and every answer says it comes from Claude, an AI.
- A change to the CV's texts writes Ask's copy again, in the same pull request. A Fink pull request needs a session to run `pnpm --dir apps/cv-web run corpus` and push the result to it.
- The month's spending survives a deploy and a rebuild of the host, because the backups hold it.
- The limit of questions forgets at each deploy, as the contact form's does.
- Before the first deploy, the owner makes the workspace with its spend limit, buys credits, and stores the key.
- A wrong price in `pricing.ts` miscounts the budget. A model the table does not know counts at a higher price than any it knows, so the error is on the safe side.

## Alternatives considered

- **Claude through Amazon Bedrock in the EU.** Questions would stay in the EU, and the bill would join AWS's. But the old way was Anthropic's own API, which the owner chose again, and the key, the limits and the workspace would move to AWS.
- **An open model on Cloudflare Workers AI.** It has a free daily allowance, but it is a new vendor, its answers are weaker, and it has no citations to link the answers to the CV.
- **The CV sent with the question by the web app.** No copy to keep in step, but anyone could send any text through the CV's key.
- **The budget in a JSON file on a volume, as before.** No table, but no backup either, and two requests at once can lose a write.
- **The budget in the API's memory.** Nothing to store, but each deploy would forget it, and the month could be spent twice.
- **The key optional in the deploy.** The first deploy would not wait for it, but Ask would go live switched off, which the owner's choice of 2026-12-23 rules out.
