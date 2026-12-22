# 0001. The CV starts from the template's API and web app

- Status: accepted
- Date: 2026-12-22
- Supersedes: none

## Context

The owner's plan for a new CV makes it a product of the zigordev platform: pages, a PDF to download and a search, in English, Spanish and Basque, and later Ask. It has no phone app. Its build started on 2026-12-21.

Every product starts as a copy of toolkit's product template at one release, as toolkit's `new-product` skill says. At v1.98.0, of 2026-12-21, the template has three apps: an API, a web app and a phone app. Two toolkit pull requests for the CV were still open on 2026-12-22: toolkit#334 dresses the CV in its ink colours, and toolkit#335 writes down how to make a product without a phone app.

On 2026-12-22 the owner first chose to wait until both had merged. Told that neither is mobile work, they changed it, in their words: "Create it now".

## Decision

- The CV is the public repo `zigordev/cv`, made on 2026-12-22 from the template at v1.98.0, toolkit's commit 145e67b.
- It takes the API and the web app, and leaves out the phone app, as toolkit#335's "A product without a phone app" says.
- The API keeps its parts for phones: the routes of "The phones for push", and sign-in's trust of the `cv://` address. Nothing calls them, and a phone app can come later without a change to the API.
- Its PostgreSQL listens on `127.0.0.1:5436` on the laptop, beside the template's on 5433, the playground's on 5434 and notifications' on 5435.
- Its pipeline has no Deploy job until `platform` has the deploy target `cv`.

## Consequences

- The CV starts with what every product gets: the design system, both languages, sign-in, telemetry, the pipeline, the contract and the user manual. Its own pages replace the template's sample step by step.
- It starts in the colours that v1.98.0 gives `cv`, lavender. Ink arrives with the release of toolkit#334, as a version update that Renovate opens.
- If the owner's reading of toolkit#335 changes its path, the CV follows in a pull request of its own.
- Sign-up sends no email until `platform` has the Kafka user and the topics of `cv-api` and notifications has its entry in `producers.json`, on the laptop and in production alike.
- No screen tests run, because `.github/workflows/ci.yml` names no `mobile-app:`.

## Alternatives considered

- **Wait for toolkit#334 and toolkit#335 to merge.** One copy with the final colours and the merged path, but the CV waits for both, and #334 waited for a Mac runner for its iPhone check.
- **Keep the phone app, as the playground does.** Its screen tests, its Expo updates and its builds would run on every pull request, for an app the plan does not have.
- **Take the API only, as notifications does.** The CV is pages, so it needs the web app.
