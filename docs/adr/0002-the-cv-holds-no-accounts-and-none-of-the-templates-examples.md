# 0002. The CV holds no accounts, and none of the template's examples

- Status: accepted
- Date: 2026-12-22
- Supersedes: the line of [0001](0001-the-cv-starts-from-the-templates-api-and-web-app.md) that keeps the API's parts for phones

## Context

The CV started on 2026-12-22 as a copy of toolkit's product template at v1.98.0, as [record 0001](0001-the-cv-starts-from-the-templates-api-and-web-app.md) says. The copy carries the template's sample: a greeting behind the flag `friendly-greeting`, notes with their pages, live updates, sign-in with its account pages, API keys, and the routes that keep people's phones for push.

The CV's plan needs none of them. Its pages are public, and a visitor never signs in. The owner reads the contact form's messages by email and the numbers in Grafana.

Question 9 of the plan asked whether the CV keeps sign-in. The enterprise way is least functionality: a system provides only what its mission needs, as control CM-7 of NIST's catalogue SP 800-53 says. A public site gets accounts only when its visitors need them. The owner's answer, on 2026-12-13: "A, drop sign-in". The phone app was settled on 2026-12-12: the CV has none.

## Decision

- The CV holds no accounts. The API has no sign-in, no API keys and no routes for phones. The web app has no sign-in, sign-up, two-factor or account pages, and no account menu.
- The template's examples go: the greeting and its flag, the notes and their pages, and live updates.
- The migration `0006_drop_the_templates_examples_and_sign_in` deletes the template's nine tables. Its pull request waits for the owner's label `destructive-migration`.
- The API keeps what the CV's own work builds on: its database with the two tables of `@zigordev/events`, its flags file, Kafka with the outbox and the consumer of outcomes, and the two helpers that name an email's request and its recipient. The contact form's email is the first to use them.
- The typed client and its generator go, because the API has no route to type. They come back from the template when the web app first calls the API.
- A private page, if the owner ever wants one, is a question of its own, with Cloudflare Access as the enterprise way.

## Consequences

- Less to run and to secure: no sign-in tables, no session secret, no `AUTH_SECRET` and no `CV_API_KEYS`. Production needs three secrets: `POSTGRES_PASSWORD`, `CV_API_DATABASE_PASSWORD` and `KAFKA_PASSWORD`.
- The API answers only `/health` and its OpenAPI pages, which list no endpoint, until the contact form's pull request.
- The start page is a placeholder until the pull request that brings the CV in three languages.
- The tests that used the greeting and sign-in prove the same wiring another way. The API's process test asks for an address that has no route, a test on a real Kafka carries an email's outcome from the outbox to the consumer, and the journey walks the start page in English and Spanish.
- A phone app would need the routes for phones back. The plan has none.
- The rest of record 0001 stands.

## Alternatives considered

- **Keep the template's sign-in for the owner alone, B in the plan.** The code exists and works in the playground. But the CV would keep the sign-in tables, the pages in every language, their tests and two more secrets, for a page only the owner reads, while email and Grafana already show the same.
- **A private page behind Cloudflare Access, C in the plan.** No sign-in code in any product. But the handbook does not list Access yet, its settings are an infrastructure change, and the page still has to be built. Its free plan covers up to 50 users, and the first paid step is $7 per user a month, read on 2026-12-13.
- **Keep the examples until the CV's own pages replace them.** Every later pull request would carry code and tests for nothing the CV does.
- **Keep the typed client with no route.** A package, and its own TypeScript 5.9.3 under toolkit's record 0036, for an empty list of routes.
