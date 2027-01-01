# cv

The CV on the zigordev platform: an API with its own PostgreSQL and a web app, with no phone app. It was made on 2026-12-22 as a copy of toolkit's product template at v1.98.0, and its next pull request took out the template's sample, as [record 0002](docs/adr/0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md) says. So the web app shows the CV on one home page in English and Spanish, with the CV as a PDF to download, and the API answers only its health route. Later pull requests added a page for each live project, the contact page and Ask, and every merge to `main` deploys the CV to <https://cv.zigordev.com>.

## What it is

A product on the platform is an API and a web app that is one of its clients. The CV starts as the smallest product of that shape, wired with the shared packages that toolkit publishes on npm as `@zigordev/*`.

| Path                       | What it holds                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/cv-api`              | The API: a Fastify service on `@zigordev/api` with two routes of its own: the contact form's, which emails the owner through the notifications service over Kafka and reads each email's outcome, and Ask's, which answers questions about the CV with Claude. Its flags in `flags.json`, its migrations in `drizzle/`, its `openapi.json`, the contact form's email in `src/generated/` and its `Dockerfile`      |
| `apps/cv-web`              | The web app: a Next.js app with the CV's home page, Ask, which answers questions about it, a page for each live project, its contact page and its privacy page, its flags in `flags.json`, its texts in `messages/en.json` and `messages/es.json`, its inlang project in `project.inlang/`, the PDF's print page and rules in `src/print/`, the script that prints the PDF in `print/`, and the `Dockerfile` of it |
| `packages/cv-api-client`   | The API's typed client, made with openapi-fetch from the types that `packages/cv-client-generator` writes out of `apps/cv-api/openapi.json`. The contact page and Ask call the API through it                                                                                                                                                                                                                      |
| `compose.yaml`             | The whole product as it runs everywhere: both apps, the API's migrate job and the product's PostgreSQL, each with its limits and health check                                                                                                                                                                                                                                                                      |
| `compose.local.yaml`       | What differs on the laptop: the images are built here, and the address is `cv.localhost`                                                                                                                                                                                                                                                                                                                           |
| `compose.production.yaml`  | What differs in production: the address, and that the deploy runs the migrate job itself                                                                                                                                                                                                                                                                                                                           |
| `compose.test.ts`          | The test that holds the three compose files and the two Dockerfiles to the container rules                                                                                                                                                                                                                                                                                                                         |
| `package.json`             | The scripts `local:up`, `local:down`, `local:reset`, `check:contract` and `test:journeys`                                                                                                                                                                                                                                                                                                                          |
| `.env.production.example`  | The names of the secrets that production needs. Only the names: the values live in AWS Parameter Store                                                                                                                                                                                                                                                                                                             |
| `.github/workflows/ci.yml` | The product's caller: the pipeline on every pull request, then Publish and Deploy on every merge to `main`                                                                                                                                                                                                                                                                                                         |
| `docs/`                    | How to start it on a clean laptop, how it reaches production, what a user can do, and the decisions about this repo                                                                                                                                                                                                                                                                                                |

Its product name is `cv`, so its apps are `cv-api` and `cv-web`. Every app has one name, in its folder, its package, its compose service, its image and its telemetry.

## Why it exists

It is the owner's CV on the web, as a product of the platform: its pages, a PDF to download and Ask, which answers questions about it, in English and Spanish. Being a product, it gets everything every product gets: the design system, its languages, telemetry, the pipeline and the deploy. [Record 0001](docs/adr/0001-the-cv-starts-from-the-templates-api-and-web-app.md) says why it starts from the template without the phone app, and [record 0002](docs/adr/0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md) why it holds no accounts.

## What it is built with

| Tool                              | What it does here                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js 26                        | Runs both apps. The API's TypeScript files run directly, with no build step                                                                 |
| Fastify 5                         | Serves the API's routes                                                                                                                     |
| Next.js 16                        | Builds the web app, and renders its page on the server at each request                                                                      |
| React 19                          | The web app's pages                                                                                                                         |
| next-intl                         | Picks each request's language, and gives each page its texts in English or Spanish                                                          |
| `@zigordev/ui`                    | Every part of the pages, from the design system, in light and in dark                                                                       |
| Playwright and axe                | Open every page in Chromium and check it for accessibility and for its content security policy, and walk the journey against the containers |
| Chromium                          | Prints the PDF: Playwright's on the laptop and in the pipeline, Alpine's own `chromium` package in the image's build                        |
| pdf.js                            | Reads the PDF back, as `pdfjs-dist`, so that its rules are checked in the file itself                                                       |
| `@fontsource/mona-sans`           | The fixed weights of Mona Sans, which the PDF embeds, because Chromium prints the variable font as Type 3 fonts                             |
| `@zigordev/rum`                   | Browser monitoring with Grafana Faro, once `RUM_URL` is set                                                                                 |
| The inlang CLI                    | Checks the texts inside `pnpm check`, through the `texts` rule of `zigordev check`                                                          |
| `@zigordev/config`                | Reads each app's settings from the environment once, and stops the app when one is wrong                                                    |
| `@zigordev/otel`                  | Each app's traces, metrics and log lines, and the answer of its health route                                                                |
| `@zigordev/api`                   | The API's base: the error format, the OpenAPI pages, the database and the stop                                                              |
| PostgreSQL 18                     | The product's database, in a container of its own on a network of its own                                                                   |
| Drizzle                           | The API's queries, and with drizzle-kit the SQL of each migration                                                                           |
| `@zigordev/test`                  | A real PostgreSQL for the API's tests, with one migrated copy per test file, and a real Kafka                                               |
| `@zigordev/events`                | Keeps the API's email requests in its own database until Kafka takes them, and reads what became of each                                    |
| `@zigordev/notifications-events`  | The request and outcome events of the notifications service, and the names of their topics                                                  |
| `@zigordev/email` and React Email | The contact form's email: rendered with React Email when the code changes, saved in `src/generated/`, and filled in at each send            |
| Docker Compose                    | Runs the product as one project of two containers, on the network of the shared services                                                    |
| The Node.js image                 | The official image on Alpine Linux, at the same Node.js version as `mise.toml`. Both images are built on                                    |
| Vitest 5                          | Tests each app's routes and pages, each app once as a real process, and the compose files                                                   |

## Quick start

There are two ways to run it. The first is the product as it runs in production, in containers. The second is the two apps as plain processes, which needs no Docker.

### In containers, behind the shared services

It needs Docker. The shared services come with it: the ingress, the telemetry agent and Grafana are the package `@zigordev/stack`, which [platform](https://github.com/zigordev/platform) publishes and this folder takes from npm. From this folder:

```bash
pnpm local:up
```

The script has two halves. `zigordev-stack up` starts the shared services and waits until each one is healthy. When they already run, it changes nothing. `docker compose up` then builds both images, starts both containers, and returns when both are healthy. The first build takes a few minutes, most of them downloads.

| Address                                  | Answers                                                                                      |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `http://cv.localhost`                    | The CV's home page                                                                           |
| `http://cv.localhost/photo`              | The photo beside the name, once `PHOTO_FILE` is set                                          |
| `http://cv.localhost/zigor-lopez-cv.pdf` | The CV as a PDF in English. `/es/zigor-lopez-cv.pdf` holds the Spanish one                   |
| `http://cv.localhost/api/v1/docs`        | The API's OpenAPI pages, at the same address as the page. They list the contact form's route |
| `http://cv.localhost/health`             | The web app's health: `ok` while the API is up, and `degraded` while it is down              |
| `http://grafana.localhost`               | Grafana. The dashboard named App, in the folder zigordev, lists `cv-api` and `cv-web`        |

`pnpm local:down` stops and removes the two containers, and leaves the shared services running, because other products use them. `pnpm local:reset` does the same, removes the product's volumes, and starts it again.

[The laptop platform](https://github.com/zigordev/toolkit/blob/main/docs/handbook/the-laptop-platform.md) explains the shared services and what an app does to be served. [Telemetry](https://github.com/zigordev/toolkit/blob/main/docs/handbook/telemetry.md) follows one request of the template through Grafana, as a trace, a log line and a metric.

### While you edit one app: hot reload

With the product up in containers, run the one app you are editing on this Mac itself. From this folder:

```bash
pnpm dev web
pnpm dev api
```

| Command        | What runs                                                   | Its address             | A saved change                               |
| -------------- | ----------------------------------------------------------- | ----------------------- | -------------------------------------------- |
| `pnpm dev web` | `next dev`, the web app's dev server                        | `http://localhost:3001` | Shows on the next look at the page, at once  |
| `pnpm dev api` | The API under `node --watch`, which restarts it on a change | `http://127.0.0.1:3000` | The API answers with it about a second later |

No image is built, and the rest of the product keeps running in its containers, behind the shared services. `pnpm dev` alone says how to name the app.

By default the web app's dev server reaches the API in its container, through the ingress at `http://cv.localhost`, for its health route. So `pnpm local:up` has to run first. To reach the API's dev process instead, run both: `pnpm dev api` in one terminal, and this in a second:

```bash
API_URL=http://127.0.0.1:3000 pnpm dev web
```

The contact form posts to `/api/v1/contact-messages` on the page's own address, and only the ingress sends that path to the API. So on `http://localhost:3001` the form says that the message did not go. Try the form at `http://cv.localhost`, with the web app in its container.

Each app reads its dev settings from its own `.env.development`. The file holds no secret, so it is committed. The app checks those settings with the same schema as in its container, and a variable set in the shell wins over the file. A missing setting stops the app with the same message as in its container. The API's watcher then waits for a change of a file before it tries again.

A dev process differs from its container in a few ways, all on purpose:

| What                | In its container                       | With `pnpm dev`                                                             |
| ------------------- | -------------------------------------- | --------------------------------------------------------------------------- |
| Where it listens    | Port 3000, reached through the ingress | `127.0.0.1` only, so nothing outside this Mac reaches it                    |
| Its version         | `local`                                | `dev`, so Grafana tells the two copies apart                                |
| Its log lines       | Read by the agent, and kept in Grafana | Printed in the terminal, where the agent does not read them                 |
| The API's telemetry | Sent to the agent at `alloy:4318`      | Sent to the agent at `127.0.0.1:4318`, giving up on a send after one second |
| The web's telemetry | Sent to the agent                      | None: `next dev` runs without `@zigordev/otel/register`, see below          |

The web app's dev server also keeps the browser's console out of its own log, with `logging.browserToTerminal: false` in `next.config.ts`. Next.js 16.4.6 writes each browser message into `.next/dev/logs`, and that write made the dev server rebuild and reload the page, which logged again, so every page reloaded forever.

It writes no instructions for AI agents into the app's folder either. `agentRules: false` keeps out Next.js's rules for agents. `experimental.agentUpgrade: false` keeps out the upgrade reminders that Next.js 16.5.1 writes into `AGENTS.md` at each start of `next dev`, and the request to npm for security notices that comes with them. The session rules of every repo come from `@zigordev/dev`, Renovate proposes each new version of Next.js, and the file's markers are comments, which the `comments` rule refuses.

The web app's dev server sends no traces and no metrics. `next dev` compiles a page the first time it is asked for, so its timings say nothing about the app. And the register entry turns every line printed to the console into a JSON line, which would hide the compiler's messages from the person reading the terminal. To see the web app's telemetry, run it in its container.

The API's dev process sends to the agent's port on this Mac, `127.0.0.1:4318`. The shared services publish it from `@zigordev/stack` 1.1.0 on, which the CV takes. When the agent cannot be reached there, the dev API writes one error line a minute about it, and carries on. That happens while the shared services are stopped, or when they were last started by a product that holds an older `@zigordev/stack`. The short send timeout keeps a restart at about a second either way.

## The settings

| Variable                                            | Read by          | What it holds                                                                              | When it is not set                              |
| --------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| `OTEL_SERVICE_NAME`                                 | Both             | The app's one name                                                                         | The app does not start                          |
| `OTEL_SERVICE_VERSION`                              | Both             | The version that runs, shown in its logs, traces and metrics                               | It is left out                                  |
| `LOG_LEVEL`                                         | Both             | `debug`, `info`, `warn` or `error`                                                         | `info`                                          |
| `PORT`                                              | Both             | The port the app listens on                                                                | 3000                                            |
| `HOST`                                              | The API          | The address it listens on                                                                  | `0.0.0.0`, every one                            |
| `DATABASE_URL`                                      | The API, the job | The address of the app's database, as its own role                                         | The app does not start                          |
| `FLAGS_FILE`                                        | Both             | The path of the app's flags file                                                           | Its own `flags.json`, beside its `package.json` |
| `KAFKA_BROKERS`, `KAFKA_USERNAME`, `KAFKA_PASSWORD` | The API          | The broker as `host:port`, and the API's Kafka user and password. All three, or none       | Kafka is off: no relay and no consumer          |
| `CONTACT_INBOX`                                     | The API          | The address that gets the contact form's messages: the owner's in production               | The app does not start                          |
| `ANTHROPIC_API_KEY`                                 | The API          | The key of the Claude Console's workspace `cv`, with which [Ask](#ask) asks Claude         | Ask answers 503, and the rest runs on           |
| `ASK_MODEL`                                         | The API          | The Claude model that answers Ask                                                          | `claude-sonnet-5-6`                             |
| `ASK_EFFORT`                                        | The API          | How much the model thinks: `low`, `medium`, `high`, `xhigh` or `max`                       | `low`                                           |
| `ASK_MONTHLY_BUDGET_USD`                            | The API          | What Ask may spend in a calendar month, in US dollars, up to 1,000                         | 5                                               |
| `DATABASE_ADMIN_URL`                                | The job          | The superuser's address, to make the app's role and database                               | The job only migrates                           |
| `API_URL`                                           | The web          | Where the web app's server reaches the API, for its health route                           | The app does not start                          |
| `APP_URL`                                           | The web          | The address people open the web app at, such as `http://cv.localhost`                      | The app does not start                          |
| `RUM_URL`                                           | The web          | The path on the product's own address where browser monitoring sends, such as `/rum`       | Browser monitoring is off                       |
| `PHOTO_FILE`                                        | The web          | The path of the owner's photo on the server, a 192 × 192 WebP that the deploy copies there | The initials show                               |
| `OTEL_EXPORTER_OTLP_ENDPOINT`                       | OpenTelemetry    | Where the telemetry goes. The compose file names the agent                                 | `http://localhost:4318`                         |
| `OTEL_RESOURCE_ATTRIBUTES`                          | OpenTelemetry    | The environment the app runs in, as `local` or `production`                                | It is left out                                  |

The compose files set every one of them that a container needs. An app reads nothing but environment variables.

## The API

The API has two routes of its own: `POST /api/v1/contact-messages`, which [the contact form](#the-contact-form) below describes, and `POST /api/v1/questions`, which [Ask](#ask) describes. It answers its health route at `/health`, inside the product's network, and shows its OpenAPI pages at `/api/v1/docs`, with the document at `/api/v1/openapi.json`. Any other address under `/api` answers 404, as a problem in the platform's format.

The template's examples went in the pull request after the copy, as [record 0002](docs/adr/0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md) says: the greeting, the notes, live updates, sign-in with its account pages, API keys and the routes for phones. The API's typed client went with them, because there was no route to type. It comes back from the template with the contact page, the web app's first call to the API.

### The contact form

`POST /api/v1/contact-messages` takes a visitor's message and emails it to the owner. It needs no credentials, because the CV holds no accounts.

| Field      | What it holds                                            | Rules                                                                                                  |
| ---------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `name`     | The visitor's name                                       | 1 to 200 characters once trimmed, with no control character, so that it can name the email's reply-to  |
| `email`    | The visitor's address, where the owner's answer goes     | An email address of at most 254 characters                                                             |
| `message`  | What the visitor wrote                                   | 1 to 5,000 characters once trimmed. Line breaks and tabs stay, and no other control character is taken |
| `language` | The language of the page the visitor wrote from          | `en` or `es`                                                                                           |
| `website`  | A hidden field that people never see, and that bots fill | Optional, at most 200 characters                                                                       |

- The answer is 202 with the request's id, `requestId`, before the email leaves. A field that breaks its rule answers 400, which names each one, and so does a field the route does not know.
- Each visitor may send five messages an hour. The sixth answers 429 `request.rate_limited`, with `Retry-After`. The API counts in its own memory, by the visitor's address from Cloudflare's header `CF-Connecting-IP`, holds an address for an hour at most, and forgets them all when it restarts. The limit comes on top of the API's 3,000 calls a minute for one address.
- A filled `website` answers 202 as if the message went, and sends nothing.
- The email goes to `CONTACT_INBOX`, from `no-reply@zigordev.com`, the notifications service's sender for `cv-api`. Its reply-to is the visitor, so the owner answers from their own inbox. The text and the HTML hold the name, the address, the message and the page's language, and the HTML escapes every one of them.
- The subject is "New message from your CV (`<reference>`)", where the reference is the start of the request's id. It names no visitor, because the notifications service keeps a subject after it deletes the bodies and the reply-to, 30 days after the email ends. And it differs for every message, so the inbox never joins two visitors' messages in one conversation.
- The API keeps nothing of a message. Its row in `events_outbox` goes as soon as Kafka takes it.

#### The contact page

The contact page, `apps/cv-web/src/app/[locale]/contact/`, holds the form and a notice under its button. The top bar of every page leads there with "Contact", which is the title of the page too, and holds the GitHub and LinkedIn profiles, so the page does not repeat them.

- The form, `contact-form.client.tsx`, checks each field in the browser with the API's own rules, from `src/lib/forms.ts`, and names each problem in the page's language, from `src/lib/field-errors.ts`. A line above the form counts the fields to fix, and the focus moves to the first of them.
- It posts to `/api/v1/contact-messages` on the page's own address, through the typed client of `packages/cv-api-client`, with the page's language. The content security policy already allows its own address, `connect-src 'self'`.
- A press on "Send message" counts even before the page's scripts have arrived. React holds it. Once they arrive, the form puts back what was typed at the press and sends it, once, however often the visitor pressed. Without that, the browser itself would send the form, with every field in the address, and the message would be lost. React's documentation does not promise that it holds a press, so the page check sends the form that early. `src/app/forms.test.ts` fails on a new form that neither hands its `action` to React nor names a `method`.
- A 202 replaces the form with "Message sent" and moves the focus there, and the page records the interaction `contact.message_sent`. A 429 says to try again in an hour, and any other answer, or none, says that the message did not go. Both keep what the visitor typed.
- The hidden field `website` sits in a box of one pixel that screen readers skip, `aria-hidden`, out of the tab order, and with `autocomplete="off"`. The form sends whatever is in it, so the API can tell a bot.
- The notice says how the message is used and kept, says apart that the visitor may object, as article 21(4) of the GDPR asks, and links to the privacy page.
- Breadcrumbs above the title lead back to the CV, before and after the message is sent, as [record 0017](docs/adr/0017-the-contact-form-keeps-a-page-of-its-own-which-leads-back-to-the-cv.md) says. The privacy page has the same ones, from `src/app/[locale]/way-back.tsx`.

The privacy page, `apps/cv-web/src/app/[locale]/privacy/`, is the long form of that notice: who is responsible, what the form and a visit collect and why, the processors and where they keep data, the transfers out of the EU, how long each copy stays, the visitor's rights, and the complaint to the AEPD. A change to what the CV collects, keeps or shares changes its texts in the same pull request.

The email is a React Email component on the parts of `@zigordev/email`, in `src/features/contact-messages/email.ts`. `pnpm --dir apps/cv-api run emails` renders it into `src/generated/emails.ts`, which is committed, and a test fails while the two differ. Each send fills the saved copy with `fillEmail`, so React Email runs only when the email changes, never in the running API.

| Log event                 | Level | Fields                  | Written when                                                |
| ------------------------- | ----- | ----------------------- | ----------------------------------------------------------- |
| `email.requested`         | info  | `requestId`, `template` | A message waits in the outbox for the notifications service |
| `contact.message_trapped` | info  | `requestId`             | The hidden field was filled, and nothing went               |

No line holds the visitor's name, address or words. When the outbox refuses a message, `request.failed` names the database's error code alone, because the database driver's own error repeats every value it was given. The metric `cv.contact.messages` counts the messages by `outcome`: `queued` or `trapped`.

`src/features/contact-messages/routes.db.test.ts` tests the route on a real PostgreSQL: the email it saves, the escaping, the reference, the hidden field, every field's rule, the limit, and the logs, also when the outbox fails.

### Ask

`POST /api/v1/questions` answers a visitor's question about the CV with Claude, an AI by Anthropic, as [record 0006](docs/adr/0006-ask-answers-from-the-cv-through-anthropics-api-and-keeps-no-question.md) says. The pages ask it, as [Ask on the pages](#ask-on-the-pages) says, and the privacy page names Anthropic. The flag `cv-ask` switches both halves, and it is on, as [the feature flags](#the-feature-flags) say.

| Field      | What it holds                                  | Rules                                                                                                |
| ---------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `question` | What the visitor asks                          | 1 to 500 characters once trimmed. Line breaks and tabs stay, and no other control character is taken |
| `language` | The language of the page the visitor asks from | `en` or `es`                                                                                         |

- The API sends Claude the CV of the page's language as one document of 20 blocks, with citations on and a cache mark, the instructions in `src/features/questions/prompt.ts`, and the question. The model is `ASK_MODEL` at the effort `ASK_EFFORT`, with at most 2,048 tokens of answer, a timeout of 20 seconds and one retry. When Anthropic's safeguards decline a question, its server-side fallback can answer with another Claude model.
- The instructions ask for two to four whole sentences, in the language of the question, that report the CV and never comment on it. They keep the CV's own names: a product engineer, never a software engineer, and projects or products, never personal projects. Claude does not know today's date, so it says since when something has gone on, and counts no years.
- An answer is 200 with `outcome: "answered"`, its text, and the parts of the CV it cites as `sources`, each with its label and its address on the site in the page's language. An answer that cites nothing counts as not in the CV.
- Claude names why it will not answer with a marker, and the API answers 200 with `outcome: "refused"` and the reason: `not_in_cv`, `contact` for a contact detail, `speculation` for what only the owner could say, such as salary, or `off_topic`. An answer that holds an email address, a phone number or a profile's address is refused as `contact` too.
- Each visitor may ask six questions an hour and fifteen a day, counted as the contact form's messages are. The next one answers 429 `request.rate_limited`, with `Retry-After`.
- Ask may spend `ASK_MONTHLY_BUDGET_USD` in a calendar month, in UTC. The API adds each answer's cost, at Anthropic's prices in `pricing.ts`, to the month's row of the table `ask_spending`, also when Claude refused or was cut short. Once the month's spending reaches the budget, a question answers 429 `question.budget_spent` with the day it resumes and `Retry-After`, and Claude is not asked. The spend limit of the Console's workspace `cv` is the second stop.
- When Claude fails or times out, the route answers 502 `question.upstream_failed`, and when the answer was cut short, 502 `question.incomplete`. While `cv-ask` is off, or `ANTHROPIC_API_KEY` is empty, it answers 503 `question.unavailable`, and Claude is not asked.
- The question is never stored or logged. It goes to Anthropic, which keeps it for up to 30 days and trains no model on it.
- `pnpm --dir apps/cv-api run ask-trial` asks Claude 25 questions, through this route's own service: the 20 that chose the model in [record 0007](docs/adr/0007-ask-answers-with-claude-sonnet-5-6-and-spends-at-most-5-dollars-a-month.md), and five about how the projects work, one for each project page. It asks them on Opus 5.6, Sonnet 5.6 and Haiku 5.5, or on the models it is given, with `--effort` as `ASK_EFFORT`. It writes a report in Markdown: the questions each model got right, its cost and its times, and every answer. `--list` prints the questions and asks nothing. It signs in through Anthropic's CLI after `ant auth login`, or with `ANTHROPIC_API_KEY`, spends real money, and stops once it has spent `--max-usd`, $2 by default.
- On 2026-12-28, with the texts of the new project pages and these instructions, Sonnet 5.6 got 25 of 25 for $0.16, with a median of 1.7 s. A visit's first question sends the whole CV, which is almost twice as long as in record 0007's test: it cost $0.026 in English and $0.033 in Spanish, and each further answer within five minutes about $0.004. So $5 a month pays for about 150 to 190 visits that ask. The score counts only outcomes and sources, so after a change of the instructions a person reads every answer. That run came before [record 0014](docs/adr/0014-a-projects-page-goes-straight-to-how-it-works.md) shortened the project pages: since then, the question about what the platform costs a month expects that the CV does not say it. Five of its questions were in Basque, and they ask the same in Spanish since [record 0015](docs/adr/0015-the-cv-speaks-english-and-spanish-only.md).

The CV's text lives in the web app, so the web app writes Ask's copy. `pnpm --dir apps/cv-web run corpus` builds it from the texts in `messages/` and the structure in `src/app/[locale]/cv.ts` and `src/app/[locale]/projects/[project]/`, and writes `apps/cv-api/src/generated/corpus.ts`, which is committed. A test of the web app fails while the two differ, so every change to the texts, a Fink pull request too, runs it in the same pull request.

| Log event               | Level         | Fields                                                                                                                                                 | Written when                                                                               |
| ----------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `question.answered`     | info          | `language`, `model`, `fallback`, `citations`, `inputTokens`, `outputTokens`, `cacheReadTokens`, `cacheWriteTokens`, `costUsd`, `monthUsd`, `budgetUsd` | Claude answered                                                                            |
| `question.refused`      | info          | `refusal`, and the same but `citations`                                                                                                                | Claude would not answer                                                                    |
| `question.incomplete`   | warn          | `stopReason`, and the same but `citations`                                                                                                             | The answer was cut short                                                                   |
| `question.failed`       | error or warn | `failure`, `status`, `model`                                                                                                                           | Anthropic refused the request as wrong, an error that a person fixes, or failed, a warning |
| `question.budget_spent` | warn          | `monthUsd`, `budgetUsd`                                                                                                                                | A question came after the month's budget was spent                                         |
| `question.settings`     | info          | `key`, as `present` or `absent`, `model`, `effort`, `budgetUsd`                                                                                        | The API started                                                                            |

No line holds the question or the answer. The metric `cv.ask.questions` counts questions by `outcome`, `cv.ask.cost` adds what they cost in US dollars, and `cv.ask.tokens` adds their tokens by `type`. The gauge `cv.ask.budget_spent` reads the share of the month's budget that is spent from the month's row of `ask_spending`, once a minute, from 0 to 1, with the attribute `budget` as `ask`. Platform's alert "A budget is nearly spent" sends the owner a quiet push once it passes 80%, and the row Budgets of the App dashboard shows it. Anthropic's client adds a span to each call, with its metadata and none of its text.

To try Ask on the laptop, run `pnpm local:up` from a shell that holds a key of your own in `ANTHROPIC_API_KEY`, which it passes to the API's container. Each question then costs real money. Without a key, the pages still offer Ask, and a question gets "Claude is not answering questions for now".

`src/features/questions/routes.db.test.ts` tests the route on a real PostgreSQL with a stand-in for Claude: the request, the answers and refusals, the costs by month, the budget, the limit, every field's rule, the flag, the key, and logs that never hold the question or the answer.

### Ask on the pages

Ask on the pages, `apps/cv-web/src/app/[locale]/cv-ask.client.tsx`, asks the route through the typed client, at `/api/v1/questions` on the page's own address. It stands in the top bar of every page, as [record 0012](docs/adr/0012-ask-sits-in-the-top-bar-which-holds-no-links-to-the-parts.md) says. From 900 px it is a field, whose questions and answer open under it, beside the page. Below 900 px it is a button with the word "Ask", which opens it over the page. It only asks: it finds no words and lists no parts, as [record 0009](docs/adr/0009-the-big-bar-only-asks-claude-and-the-top-bar-leads-through-the-cv.md) says. The page's server reads `cv-ask` from the web app's own `flags.json`, so no page shows the field while the flag is off.

- The field reads "Ask about my work". The button below 900 px is named "Ask my CV" for a screen reader. With nothing typed, it offers three questions to try, and choosing one asks it. Typed words leave one row, "Ask Claude", with an AI badge, and Enter on it asks. From 900 px the field also has an Ask button.
- The design system's `SearchAnswer` takes the row's place: "Claude is reading the CV…", then the answer under "Answer by Claude, an AI", its sources as links, a note that links to the privacy page's part `#ask`, and "New question". On the home page, a source there scrolls to its part and moves the focus to it, and a source that is a project chooses its layer in the drawing. Any other source opens its page.
- While an answer is open on the home page, the drawing lights the layers that the answer cites, in place of the chosen one, and the jobs, skills and studies it cites are marked. `system.client.tsx`, beside the field, holds what is chosen and what is cited, for the field and the page together.
- Each refusal and each failure gets a line of its own: the CV does not say, a contact detail, a question only the owner could answer, a question off the CV, too many questions, a spent budget, Ask switched off, and any other failure. Four of them link to the contact page: the CV does not say, a contact detail, a question only the owner could answer, and too many questions.
- A question above 500 characters gets a line that says so, and never leaves the page. Typing again, or "New question", drops the answer, and an answer that arrives after its question is gone is dropped too.
- The page records `search.question_asked`, with how the question ended as `outcome`: `answered`, the refusal's reason, or what stopped it. It never sends the question.

### The database

The product's PostgreSQL runs as `cv-postgres`, on the network `cv`, which only the API and its job join. On the laptop it also answers at `127.0.0.1:5436`, so that `pnpm dev api` reaches it. The API connects as its own role, `cv_api`, to its own database, `cv_api`.

Before the API starts, the one-shot job `cv-api-migrate` runs on the API's own image: it makes the role and the database when they are missing, and applies the migrations in `apps/cv-api/drizzle/`. On the laptop the API waits for it. In production the deploy runs it once, before the new version starts, and stops when it fails. The handbook page [Data](https://github.com/zigordev/toolkit/blob/main/docs/handbook/data.md) explains why.

The database holds three tables: `events_outbox` and `events_handled`, which `@zigordev/events` keeps for the emails, and `ask_spending`, one row a month of Ask's questions, tokens and cost, from migration 0007. Migration 0006 deleted the template's nine tables of notes, phones and sign-in. On a laptop that ran the CV before, the job deletes them at the next `pnpm local:up`.

A change to the tables is a migration, and a change to a route regenerates the OpenAPI file:

```bash
pnpm --dir apps/cv-api run db:generate --name <change>
pnpm --dir apps/cv-api run openapi
```

The first writes the SQL of a schema change into `drizzle/`, which is read and committed as it is. The second writes `openapi.json`, and a test fails while the file and the code differ.

## The emails through notifications

The API never sends mail itself. It hands each email to the notifications service as a request event over Kafka, and reads what became of it, as [record 0042](https://github.com/zigordev/toolkit/blob/main/docs/adr/0042-notifications-takes-requests-and-gives-outcomes-over-kafka.md) says. Kafka is reached only through [`@zigordev/events`](https://github.com/zigordev/toolkit/blob/main/packages/events/README.md), and the events themselves come from [`@zigordev/notifications-events`](https://github.com/zigordev/notifications/blob/main/packages/notifications-events/README.md), which the notifications repo publishes.

The contact form's email is the only one. Sign-in sent the template's emails, and it went with [record 0002](docs/adr/0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md).

```mermaid
flowchart LR
  form["The contact form"] --> outbox["events_outbox in the API's database"]
  outbox --> relay["The relay, every second"]
  relay --> requests["notifications.requests.cv-api"]
  requests --> service["The notifications service: Mailpit or SES"]
  service --> outcomes["notifications.outcomes.cv-api"]
  outcomes --> consumer["The API's consumer logs email.sent or email.failed"]
```

1. The contact form's route saves each email as an `email.requested` event in the table `events_outbox`, in the API's own database, under an id from `src/plugins/emails.ts`.
2. The relay of `@zigordev/events` sends the saved events to the topic `notifications.requests.cv-api` within a second. While Kafka is down they wait in the table.
3. The notifications service delivers the email, from `no-reply@zigordev.com`, the first sender of `cv-api` in its `producers.json`. On this Mac the email lands in Mailpit, at `http://mail.localhost`.
4. The service answers on `notifications.outcomes.cv-api`, and the API's consumer, in the group `cv-api.notification-outcomes`, logs the answer.

A request's id comes from a key that the sender gives each email: it is the SHA-256 of the app's name and the key, written as a UUID of version 8. The notifications service accepts an id once, so a retry never sends twice. The contact form draws a random key for each message.

| Log event      | Level | Fields                                        | Written when                                           |
| -------------- | ----- | --------------------------------------------- | ------------------------------------------------------ |
| `email.sent`   | info  | `requestId`, `attempts`                       | The notifications service says the mail server took it |
| `email.failed` | warn  | `requestId`, `attempts`, `reason`, `smtpCode` | The notifications service says it will never send it   |

No line carries an address, a subject or a link. `@zigordev/events` adds the numbers of the outbox, the consumer's lag and the dead letters, and `/health` names two parts. `kafka` turns the answer to `degraded`, not `error`, while Kafka is down. `topics` turns it to `error` while Kafka says that a topic the API reads does not exist, a mistake in the setup that a deploy must not ship.

Kafka is optional. The three `KAFKA_` settings come all together or not at all. Without them the API starts no relay and no consumer.

### What the broker and the service need first

| What                                                                                                                           | Where                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| The two topics of `cv-api` with their dead-letter topics, and the rule that lets the notifications service set a request aside | `platform`'s `KAFKA_SETUP`, on every broker, since [platform#163](https://github.com/zigordev/platform/pull/163) on 2026-12-22 |
| The Kafka user `cv-api`, and the rules that let it write its requests and read its outcomes                                    | The same pull request. Its password is `/cv/KAFKA_PASSWORD` in production, and `local-only-cv-api` on the laptop               |
| The entry of `cv-api` in `apps/notifications-api/producers.json`                                                               | `notifications`, since [notifications#78](https://github.com/zigordev/notifications/pull/78) on 2026-12-22                     |

All three work in production since 2026-12-22. On the laptop, the broker learns them when the shared services start from `@zigordev/stack` 1.17.0 or later, and the CV's catalog still names 1.16.0. The laptop's notifications service reads `cv-api`'s requests once the stack runs its image of commit 90cf594 or later, and 1.17.0 still runs one from 2026-12-10. Until both arrive, the API answers `degraded` on `/health` there, with `kafka` down, and a contact message waits in `events_outbox`. The pages work. In production the password lives once, at `/cv/KAFKA_PASSWORD` in Parameter Store: the API reads it as `KAFKA_PASSWORD`, a name in its `.env.production.example` without the app's name in front, and the shared services read the same parameter to make its Kafka user, as `platform`'s record 0028 says.

`pnpm dev api` reaches the broker at `localhost:9094`, the port that the shared services publish for apps outside a container, with the settings in `apps/cv-api/.env.development`.

`src/plugins/notifications.test.ts` checks the consumer: the topic and the group it reads, and the log line of each outcome. `src/plugins/emails.test.ts` checks the request's id and the recipient. `src/plugins/notifications.db.test.ts` runs the path on a real PostgreSQL and a real Kafka, which the API tests' global setup starts, on topics of its own: the API names `kafka` and `topics` up on `/health`, and an `email.sent` saved in the outbox reaches the consumer's log within seconds.

## The texts in English and Spanish

Every text of the web app exists in English and in Spanish, in `apps/cv-web/messages/en.json` and `messages/es.json`, under the same names. Fink, the editor for translators, can change them too. [Web apps](https://github.com/zigordev/toolkit/blob/main/docs/handbook/web-apps.md) explains the whole of it: how a page reads its texts, how a request picks its language, and the check.

- **The language:** the address says it, as [record 0089](https://github.com/zigordev/toolkit/blob/main/docs/adr/0089-every-web-app-puts-its-language-in-the-address.md) decides. English has no prefix, `/`, and Spanish starts with `/es`. The language selector in the top bar of every page links to the same page in each language. Nothing follows the browser's language, and no cookie keeps it. The CV had Basque pages too, until [record 0015](docs/adr/0015-the-cv-speaks-english-and-spanish-only.md) took them away: an address that starts with `/eu` leads for good to the same page in English, through `redirects` in `apps/cv-web/next.config.ts`.
- **The texts in a page:** `getTranslations('cv')` in a server component, `useTranslations('failure')` in a component that runs in the browser. The names are typed from `en.json`, so `pnpm check` fails on a page that asks for a name with no text. The CV's own texts sit under `cv`, and `apps/cv-web/src/app/[locale]/cv.ts` reads each one by its full name, so `inlang check` sees every one in use. The files of the [project pages](#the-project-pages) do the same with `projectPage`. A list of skills is one text, its items split at commas.
- **The texts in the browser:** a page arrives with its texts in the HTML, and the browser gets only the parts that its own components read: `contact`, `failure`, `fields` and `search`, listed in `src/i18n/browser-messages.ts`. A component that reads another part adds it there, and a test fails until it does.
- **The check:** `pnpm exec zigordev check texts` runs `inlang check` on `apps/cv-web/project.inlang`, and fails on a text missing or empty in one language, short of a variable, or used by no code.

## The logo

The CV shows a logo made from one shape, as [Logos](https://github.com/zigordev/toolkit/blob/main/docs/handbook/logos.md) says. The shape, `logo/mark.svg`, is a page drawn as a speech bubble, because this CV answers questions. The owner chose it on 2026-12-24 from three drafts. Its edges fall on the pixels of a 16 px tab icon, so it stays sharp there.

`logo/logo.json` names the product, `cv`, so the tile takes the colour that `@zigordev/tokens` holds for the CV, cobalt, as the pages do. Run the command from this folder after a change to the shape or to the CV's colours in `@zigordev/tokens`, and commit what it writes:

```bash
pnpm exec zigordev logo
```

It makes the five files of the web app again and records them in `logo/made.json`.

- **The web app.** Next.js finds the tab icons, the home-screen icon and the logo's shared-link picture in `src/app`, and names them in the head of every page. Each page in a language draws a shared-link picture of its own instead, as the part on shared links says, so the logo's shows only on a page outside the two languages. The top bar shows the owner's initials instead, or the photo from `/photo` once `PHOTO_FILE` is set, which the proxy also leaves out. A shared link's picture needs a full address, so the web app reads its own address from `APP_URL`, and does not start without it. The proxy leaves every logo file out, so none of them carries a content security policy. The image copies `public/`, where `logo/email.png` waits for the emails, which do not show it yet.

## The pages and their security

Every page wears the design system, `@zigordev/ui`, and follows the device's light or dark setting. The language layout, `src/app/[locale]/layout.tsx`, draws the design system's app shell: a skip link, a top bar that stays at the top of the screen, and one `<main>`. The CV has its home page, a page for each live project, the contact page and the privacy page, and the shell has no main places, because the whole CV is one page of about three screens. The top bar, `src/app/[locale]/top-bar.client.tsx`, holds the owner's initials, Ask, the two actions, which are "Download CV" and "Contact", the GitHub and LinkedIn profiles as logos, and the language selector, which names each language in its own. `bar-actions.tsx`, beside it, draws the actions and the profiles. The actions show their words from 960 px and their icons alone below it. Below 600 px the two icons sit beside a menu button. The menu holds the actions in words, the profiles and the language selector. Below 360 px only the menu holds the actions. [Record 0010](docs/adr/0010-the-top-bar-holds-the-pdf-the-message-and-the-profiles.md) and [record 0012](docs/adr/0012-ask-sits-in-the-top-bar-which-holds-no-links-to-the-parts.md) say why. The home page starts with the name, the role, the owner's line and the projects as one drawing, which [The projects as layers](#the-projects-as-layers) explains. Below it, each part puts its name beside its content from 960 px. [Web apps](https://github.com/zigordev/toolkit/blob/main/docs/handbook/web-apps.md) explains each part.

`apps/cv-web/src/proxy.ts` gives every page a content security policy with a fresh nonce: only scripts and styles that carry it run, from the page's own address, and nothing may show the page in a frame. So every page is rendered per request. The app has its own 404 page and error page, in each language, because those of Next.js set inline styles.

Every link to GitHub or LinkedIn opens in a new tab, so that the CV stays open, as the owner asked on 2026-12-24. Each one says so to a screen reader: the two logos of the top bar in their names, and the links to code on the project pages through `src/app/[locale]/new-tab-link.tsx`. Every other link opens in the same tab.

What a mouse shows while it rests on a link or a button, such as the darker line under a link, a finger shows while it presses. A touch screen keeps `:hover` after a tap, until the next tap somewhere else, so the line would stay dark after the finger has left it. Each `:hover` in a style sheet of the CV therefore sits inside `@media (hover: hover)`, beside a rule that gives `:active` the same look, as [the design system](https://github.com/zigordev/toolkit/blob/main/packages/ui/README.md#the-styles) writes its own. The page check fails on one that does not.

`pnpm test:browser`, from the root, runs the web app's browser tests and then its page check, in Chromium. The browser tests render the language selector, the top bar with its menu, Ask, the contact form and browser monitoring, click as a person would, and cover every module named `*.client.tsx`, which `pnpm check` leaves out of its coverage, against the same floor of 90%. The page check starts the web app from its build with a stand-in for the API and with `cv-ask` on, from a flags file of its own, and opens every page: in English and Spanish, in light and in dark. It also asks on the home page in each of them, and checks the questions to try and then the answer with axe. It asks from the middle of the page and follows a source to its part, opens Ask and the menu on a phone and checks each with axe, and follows the initials home and back to the top. It presses each layer of the drawing and sees the page of that project open, taps one on a phone, which only chooses it, and reads the colours of the chosen layer and of the others. It fails when a name leaves its own layer. It opens every flow of every project, and fails when a name leaves its tile or its place, when an arrow runs through a name, and when the title reaches the buttons. It reads every style rule of each page, and fails on a look for a mouse that a touch screen would keep after a tap. It prints the page of a project and the home page, and sees every flow and every project on paper. It fails on any finding of axe, on anything the policy blocks and on any error in the browser. It also reads the initials and the profile markup, reads each page's share tags and fetches its picture, fetches every address in the sitemap, follows the addresses of the old Basque pages, serves the PDF in each language and reads it against its rules, downloads it from the top bar, and draws the top bar at every width from 320 to 1440 px in each language, with touch and without, failing when two parts overlap, when one leaves the screen, when the initials leave the edge of the page, when Ask's words are cut and when an action is missing or offered twice. Before both, `pnpm test:browser` prints the PDF, as the next part says. The pipeline's Browser job runs all of it on every pull request. Run `pnpm build` first.

`pnpm test:journeys` runs the journey, `apps/cv-web/journeys/start.test.ts`, in Chromium, against the CV's own containers behind the ingress at `http://cv.localhost`, so start them first with `pnpm local:up`. It opens the home page, scrolls to its projects and types in Ask from there without asking, because each question costs money, then turns the page Spanish through the language selector, and loads it again. Then it downloads the Spanish PDF from the top bar and reads it against its rules, which proves that the image carries the files its build printed. Then it follows "Contact" from the Spanish CV, checks that the hidden field takes no room, and sends a message through the ingress to the API, which answers 202. It sends a made-up address of a documentation range in `CF-Connecting-IP`, as Cloudflare would, so each run gets its own limit of five an hour. Last, it opens the page of every project from its layer on the home page, presses the button of another flow and sees that flow, and goes back through the breadcrumbs each time, to the same layer. It proves the wiring that every product keeps: the ingress, the web app in its container and the language in the address. It does not test each page, which the page check does. On the way it measures LCP, INP and CLS on each page it loads, prints them, and fails above the thresholds that web.dev calls good: 2.5 seconds, 200 milliseconds and 0.1. The CV's own journeys come with its pages, as [record 0076](https://github.com/zigordev/toolkit/blob/main/docs/adr/0076-the-template-tests-its-web-app-with-one-journey-and-a-speed-check.md) says. The pipeline's Journeys job runs it on every pull request. Chromium has to be installed once: `pnpm exec playwright install chromium`.

Browser monitoring starts on every page once `RUM_URL` names a path on the product's own address. The compose files set it to `/rum`, which platform's shared services route to Alloy's Faro receiver on every address, the laptop's from `@zigordev/stack` 1.11.0 on. [`@zigordev/rum`](https://github.com/zigordev/toolkit/blob/main/packages/rum/README.md) runs Grafana Faro and keeps every query, user and console line in the browser. The CV tracks two interactions of its own, listed in `apps/cv-web/src/lib/interactions.ts`: `search.question_asked`, when Ask answers or does not, with how it ended as `outcome`, and `contact.message_sent`. It never sends the words typed. Grafana's dashboard Browsers shows what the pages send, for `cv-web`: the visits, the pages opened, the page speed and the browser errors. The laptop's Grafana gets it with the first `@zigordev/stack` release after 1.19.1.

A test of the web app never writes out a text: it reads it from the messages with `textsIn` from `apps/cv-web/test/texts.ts`, so a translator who changes a text in Fink breaks no test.

### The projects as layers

The home page draws the projects as one system, as [record 0016](docs/adr/0016-the-projects-stand-on-the-first-screen-as-layers-in-cobalt.md) says. The services and the bases are plates, one on top of the other, and the products are tiles on the top plate. The words of the chosen one stand beside the drawing, or under it below 960 px.

- **Choosing and opening.** Each layer is a link to its project's page. Resting the pointer on it or reaching it with the keyboard chooses it, and a press opens its page. On a touch screen the first tap chooses it, and the second opens it. On a computer the other layers leave first and the chosen one moves to the middle, where its page draws it, unless the device asks for less motion. A breadcrumb of a project's page leads back with that layer chosen.
- **The order** is that of `projects.items` in `src/app/[locale]/cv.ts`, from the ground up. An item with a `logo` is a product, so it is a tile, and `src/app/[locale]/product-logo.ts` holds the shape of each logo. The logo is drawn in one ink, in light and in dark. A logo in its own colours stays with its product: here only the tab icon carries the CV's.
- **A project in development**, `live: false` in `cv.ts`, has no page, because nothing of it runs yet. Its layer has a dashed line, says so in its words, and opens nothing. The PDF and Ask's copy of the CV hold the same words, and an answer of Ask that takes from them leads to the layer. Gpool and the trading bot joined this way on 2026-12-24, at the owner's word. When one goes live, the same pull request sets `live`, writes its page and adds its id to `projectPageIds`.
- **More products.** The drawing keeps its size, and its tiles get smaller. Up to 4 products stand at the size of today. Up to 9 have a smaller name, which a phone leaves out, and up to 16 show their logo alone. The name of the chosen one always stands in the words. With a seventeenth the tests fail.
- **Names.** A project's name is a word or two, with no article: Platform, Toolkit, Notifications, Design system and CV, as the owner asked on 2026-12-28. The kind of thing it is, such as "Shared infrastructure", stands on the plate too, and never repeats the name. After a change to a name, the page check fails when it leaves its layer, in either language, at 1280 and at 390 px.

The drawing is [`LayerStack`](https://github.com/zigordev/toolkit/blob/main/packages/ui/README.md#the-layer-stack) of `@zigordev/ui`, and `LayerStackPicture` draws the same for the pictures of shared links. `src/app/[locale]/project-layers.client.tsx` gives it the projects, keeps the chosen one, and opens its page once the layer has moved.

The colour is cobalt, on what is chosen and on what belongs to it. It comes from `@zigordev/tokens`, in light and in dark. `src/app/[locale]/look.css` holds the little that is the CV's own: the weight and the size of the title, and the width of the page.

### The project pages

Each live project on the home page has a page at `/projects/<project>` and `/es/projects/<project>`, where the project is `platform`, `toolkit`, `notifications`, `design-system` or `cv`. The project's layer on the home page opens it, and so does "How it works" beside the drawing. It shows how the project works and what each piece of it is for, as [record 0013](docs/adr/0013-a-projects-page-shows-how-it-works-and-what-each-piece-is-for.md) says. The page, `apps/cv-web/src/app/[locale]/projects/[project]/`, takes the project's kind, name, status, line and stack from the home page's texts, and the map and the table from `projectPage` in the messages. It gives no role, no dates and no boxes with numbers, as [record 0014](docs/adr/0014-a-projects-page-goes-straight-to-how-it-works.md) says. Breadcrumbs lead back to the project's layer on the home page, and the code link, beside the table, goes to the project's repo on GitHub. An address that names no project is the language's 404 page.

- **How it works** is the project's layer, opened: [`OpenLayer`](https://github.com/zigordev/toolkit/blob/main/packages/ui/README.md#the-opened-layer) of `@zigordev/ui`. The project's pieces stand on it as tiles, in the places where they run, seen straight from the front, as [record 0018](docs/adr/0018-a-projects-map-is-seen-straight-from-the-front.md) says. A button for each flow lights the tiles that it passes, with numbers and arrows, and shows its title and text above the drawing and its steps below it. Resting the pointer on a tile marks its step, and the other way round. Below 960 px the steps are the drawing, each with a small plate that carries its icon. Each project has a file of its own beside the page, such as `platform.ts`, or `this-cv.ts` for the CV. It holds the icon of each piece, the rows of the drawing, the steps of each flow, and the key of every text.
- **What each piece is for** is a table, from the same file: each piece, what it does here, and why it is this one.

Each row of the drawing has six cells, with a dot for an empty one. The design system works out the ground of each place and a free way for each arrow, around the other tiles and beside the names. A layout that cannot be right, such as an arrow with no free way or a row of five cells, fails the tests. The names have to be short: a tile has room for about 15 letters. The page check opens each flow in both languages, and fails when a name leaves its tile or its place, or when an arrow runs through the name of a place. After a change to the rows, look at each flow too. A test fails when the messages hold a text that a page does not show. The names in the tables take no article, as the names of the projects take none.

The numbers in the flows and the tables are real and measured, with their date where they can change. A pull request that changes one says where it was measured.

| Project       | Number                                                    | Where it comes from                                                                                     |
| ------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Platform      | About $73 a month for Kafka hosted by AWS                 | toolkit's record 0039, with AWS's prices                                                                |
| Platform      | Back in 7 min 25 s, and 51 s to roll back                 | The rebuild of 2026-12-09, and the drill of 2026-12-11                                                  |
| Toolkit       | 14 packages, and 141 versions in the first month          | npm on 2026-12-24, and the releases on GitHub from 2026-11-22 to 2026-12-22, both at 19:20 UTC          |
| Toolkit       | More than 2,800 tests                                     | `pnpm check` in toolkit on 2026-12-27, with 2,826                                                       |
| Toolkit       | A copy with all its checks in less than 3 minutes         | The rehearsal of 2026-12-27, in platform's `docs/measures.md`                                           |
| Notifications | About 46 MB for React Email                               | toolkit's record 0047                                                                                   |
| Design system | 74 components for the web, and 45 for phones              | What `@zigordev/ui` and `@zigordev/ui-native` export, on 2026-12-27                                     |
| CV            | 20 questions right, at half the cost and in half the time | [Record 0007](docs/adr/0007-ask-answers-with-claude-sonnet-5-6-and-spends-at-most-5-dollars-a-month.md) |

### Shared links and search engines

Every page, in each language, names itself for a link pasted into a chat or a social site, and for search engines. `pageMetadata`, in `apps/cv-web/src/app/[locale]/page-metadata.ts`, gives each page its title and description, its own address as the canonical one, a large card for X, and the Open Graph tags: the title, the description, the address, the site's name, the type, `profile` for the home page and `website` for the rest, and the language, `en_GB` or `es_ES`, with the other as its alternate.

Each page also draws its own picture: 1200 × 630 px in the CV's light colours, with the page's title, its label, a line and the site's address at the left, and the drawing of the projects at the right. The home page shows the name, the role and the owner's line, and a project's page its name and kind, with its own layer lit. The contact and privacy pages show their names, the owner's name and the role. `share.tsx`, beside `page-metadata.ts`, draws it with `ImageResponse` from Next.js, and the page's `opengraph-image.tsx` names it, so the head carries one `og:image` at `/<language>/…/opengraph-image/share`, with its size and a text for screen readers. The renderer reads no CSS variables and no WOFF2, so the colours come from `@zigordev/tokens/native`, and the text is the fixed Mona Sans of `@fontsource/mona-sans`, in WOFF. A picture weighs about 100 to 120 KB, far below the 600 KB that WhatsApp takes. It is drawn on each request and kept for an hour, `cache-control: public, max-age=3600`, because its address stays the same when a text changes. The photo is never in it.

`/sitemap.xml`, from `src/app/sitemap.ts`, lists the 16 addresses, eight pages in two languages, each with its other language and English as `x-default`. `/robots.txt`, from `src/app/robots.ts`, lets every crawler read the pages, keeps them out of `/api/` and `/photo`, and names the sitemap. Both write full addresses from `APP_URL`. The proxy leaves the pictures, the sitemap and `robots.txt` out, so none of them is redirected or carries a policy. The CV has no Search Console or Bing account, as the owner chose on 2026-12-13: search engines find the sitemap through `robots.txt`.

## The PDF

The CV comes as a PDF in each language, at `/zigor-lopez-cv.pdf` and `/es/zigor-lopez-cv.pdf`. "Download CV" in the top bar of every page links to the language of the page, with `download`, so the browser saves `zigor-lopez-cv.pdf`. The route, `apps/cv-web/src/app/[locale]/zigor-lopez-cv.pdf/route.ts`, sends the file to show in the browser, and forbids Cloudflare and the browser to keep it, so a new release shows its own PDF at once. Where no file was printed it answers 404 and logs `pdf.unreadable` as a warning, with the language and the error's code. [Record 0004](docs/adr/0004-the-cv-prints-its-pdf-from-its-texts-while-the-image-is-built.md) says why it is made this way.

The PDF is printed from the same texts as the pages, and git never holds it. `apps/cv-web/src/print/` holds the print page, one column written from the CV in one language with the fixed Mona Sans embedded, and the rules the file keeps. `apps/cv-web/print/make.ts` prints the page in each language with Chromium, reads each file back with pdf.js through `print/read.ts`, and fails on a broken rule. From this folder:

```bash
pnpm --dir apps/cv-web pdf
```

It writes `apps/cv-web/pdf/zigor-lopez-cv.<language>.pdf`, which git ignores, and prints one line per language. It uses Playwright's Chromium, or the one that `CHROMIUM_PATH` names. The image's build names Alpine's own, `/usr/bin/chromium`, because Playwright's does not run on Alpine, and a broken rule fails the build. `pnpm dev web` serves the files once they are printed.

| Rule                                                                                         | How the check reads it                                              |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Real text in one column: the name, the role and place, the contact line, then the five parts | Each of those lines, in that order                                  |
| The projects on page 2, and two pages in all                                                 | Page 2 starts with the heading of the projects                      |
| Standard section names                                                                       | The headings, against one list per language                         |
| The site, GitHub and LinkedIn written out, and no email or phone                             | The contact line, and no email address or long number anywhere else |
| Every job as its title and company, then its dates, in one format                            | One line per job, one shape of date, one word for now               |
| Nothing in a page header or footer                                                           | The name once, and no page number                                   |
| Fixed fonts, never Type 3, and whole letters                                                 | The fonts in the file, no joined "fi" or "fl", every text whole     |
| One ink for the text, and the accent for the headings                                        | The colours of the texts in the file                                |
| Tagged, with bookmarks, titled "Zigor López, CV", in its language                            | The file's tags, bookmarks, title and language                      |

The text has one ink on purpose, with no grey for the dates, the addresses and the technologies. When Chromium prints, it turns a text that is too light for white paper nearly black, and leaves one that is a shade darker as it is. The design system's small grey crossed that limit with version 1.122.0, so a shade that nobody notices on the screen would have changed the look of the PDF.

`src/print/rules.test.ts` breaks each rule once on purpose and sees it fail. `pnpm test:browser` prints the files before its tests, and the page check reads them back. The journey downloads the Spanish file from the container, and the image's build prints both again.

## The feature flags

Each app keeps its flags in its own file, `apps/cv-api/flags.json` and `apps/cv-web/flags.json`, and reads them through [`@zigordev/flags`](https://github.com/zigordev/toolkit/blob/main/packages/flags/README.md), as toolkit's record 0046 says. Each image carries its file, so a flag changes through a pull request and takes effect with the deploy. No flag server runs. The web app reads its file once, before it serves, and the page's server asks it; the browser gets only what the page shows.

The CV has one flag, `cv-ask`, which switches [Ask](#ask) in both apps, and goes by 2027-03-31. It is on, since the test of 20 real questions in [record 0007](docs/adr/0007-ask-answers-with-claude-sonnet-5-6-and-spends-at-most-5-dollars-a-month.md) chose Ask's model and budget. A test of the web app fails while the two files hold it differently, so one pull request switches both, and setting it to `off` in both is how Ask stops. The template's one flag, `friendly-greeting`, went with the greeting.

Every flag carries a removal date in `metadata.removeBy`. The `flags` rule of `zigordev check` fails `pnpm check` on a flag without one, or past its date.

A test sets a flag by pointing `FLAGS_FILE` at a file of its own.

## How each app starts

Both start the same way: Node.js loads `@zigordev/otel/register` with `--import`, before any code of the app. Telemetry is then in place when the web server is created, so each request gets a span and a duration, in the web app too. The last line of each `Dockerfile` is that same command.

An app that misses a setting stops at once: it writes which settings are wrong to its error output, and ends with code 1 before it takes a request. The API gets this from Node.js, which ends a process on an error that nobody caught. Next.js catches what its start hook throws and carries on, so the web app ends the process itself. Its start hook is `src/instrumentation.ts`, and the part of it that only Node.js can run is `src/lib/start.ts`. It also reads the flags file before the app takes a request, and a file it cannot read stops it the same way, with `service.start_failed` in its log, so a broken file fails the deploy's health check and never a page.

The API's start lives in `src/start.ts` too. `start()` reads the settings, builds the app, listens and writes `service.started`. The server it returns has a `stop()`, which writes `service.stopping`, closes the app, sends the last telemetry and gives the exit code. `stopOnSignals()` calls it on a SIGTERM or a SIGINT. `src/main.ts` is the two lines that join them.

That keeps every line that does something inside the tests' reach. A test that starts `src/main.ts` as a process of its own proves the real start and stop, but coverage cannot see inside that process. The CV counts the coverage of its apps alone, against the same floor of 90%.

## How it runs in containers

`compose.yaml` describes each service once, the way it runs everywhere. The other two files hold only what differs.

| What                 | In `compose.yaml`                                                                                                                                    | Why                                                                                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The image            | `ghcr.io/zigordev/<app>:${VERSION:-local}`                                                                                                           | One image per app, tagged with the version that runs                                                                                                                 |
| The version          | `VERSION` also becomes `OTEL_SERVICE_VERSION`                                                                                                        | The telemetry names the same version as the image. A laptop build is `local`                                                                                         |
| The user             | `user: "1000:1000"`, the user `node` of the image                                                                                                    | Nothing runs as root                                                                                                                                                 |
| The file system      | `read_only: true`. Each app gets `/tmp` in memory, of 1 MiB, for the drain below, and the web app one more folder of 64 MiB for the cache of Next.js | A process that is broken into can change no file                                                                                                                     |
| The privileges       | `cap_drop: [ALL]` and `no-new-privileges`                                                                                                            | The process holds no special right and can gain none                                                                                                                 |
| The first process    | `init: true`                                                                                                                                         | Signals reach the app, and no dead child process stays behind                                                                                                        |
| The stop             | `stop_grace_period: 30s`                                                                                                                             | The app gets 30 seconds to finish its requests after a SIGTERM                                                                                                       |
| The limits           | 256 MiB and one CPU for each app, and 128 MiB and one CPU for the database                                                                           | One app can never take the host down                                                                                                                                 |
| The health check     | It fails while `/tmp/drain` exists, and otherwise `wget` asks `http://127.0.0.1:3000/health`, every 2 seconds until it first passes, then every 10   | Compose and the deploy know when the app can take requests, and the ingress stops sending it requests while it drains                                                |
| The drain            | The label `docker-rollout.pre-stop-hook: "touch /tmp/drain && sleep 35"`                                                                             | On a deploy, docker-rollout writes `/tmp/drain` in the old container. Its health check fails within 30 seconds, the ingress takes it out, and only then does it stop |
| The restart          | `restart: unless-stopped`, for both apps and the database. The migrate job keeps `restart: "no"`                                                     | The host restarts itself at night for its updates, and everything comes back                                                                                         |
| Images of others     | The database's image is pinned by its digest: `postgres:18.7-alpine3.24@sha256:…`. The API's tests read it from `compose.yaml`                       | The host runs exactly the image that was checked, and the tests run the same one. Renovate proposes a new digest                                                     |
| The route            | Two labels: `traefik.enable`, and the port the app listens on                                                                                        | The ingress finds the app by its labels. No port is published                                                                                                        |
| The network          | `zigordev`, which the shared services create                                                                                                         | The ingress and the telemetry agent are reached by name on it                                                                                                        |
| The telemetry target | `OTEL_EXPORTER_OTLP_ENDPOINT: http://alloy:4318`                                                                                                     | Every app sends to the agent, and never to Grafana itself                                                                                                            |

`compose.local.yaml` adds how each image is built, the environment name `local`, and the address: the web app answers at `cv.localhost`, and the API at the same address under `/api`. `compose.production.yaml` adds the environment name `production` and the address `cv.zigordev.com`. The web app's own address, `APP_URL`, is in `compose.yaml` as `https://cv.zigordev.com`, because the web app does not start without it and the contract starts the product from `compose.yaml` alone. `compose.local.yaml` replaces it with `http://cv.localhost`. The API's own health route is not reachable from outside: `/health` at the product's address is the web app's.

The limits come from measurements. On 2026-11-23, after 800 requests through the ingress, the template's API held 65 MiB and its web app 110 MiB. On 2026-12-23, on the laptop, the CV's API held 98 MiB, its web app 98 MiB and its PostgreSQL 39 MiB. The owner then cut the template's 384 MiB for the web app and 256 MiB for the database to 256 and 128, so that the limits of everything on the host add up to 3,664 MiB, within its 3,823 MiB. With the template's, they would have come to 3,920 MiB.

The three limits add up to 640 MiB, the CV's `memory` in platform's `infra/products.json`. A new limit changes that number too, because platform's `pnpm check` keeps the sum of all limits within the host's memory, as [its record 0044](https://github.com/zigordev/platform/blob/main/docs/adr/0044-the-memory-limits-of-everything-on-the-host-fit-its-memory.md) says.

The start time of the health check comes from a slow start. On 2026-12-07, on a host that had just booted, a product's API took 64 seconds to answer, past the 50 seconds or so it had then. So each app gets 120 seconds, as [record 0071](https://github.com/zigordev/toolkit/blob/main/docs/adr/0071-apps-get-120-seconds-to-start-before-their-health-check-counts.md) says. A failed check does not count until the app has passed one or the 120 seconds are over. An app that starts well is healthy at once, and one that never answers is unhealthy after about 140 seconds.

### How the images are built

Both images are built from the root of the repo, because the apps use its lockfile, its settings and its packages. `compose.local.yaml` names that root as the build context. Each `Dockerfile` has its own ignore file beside it, `Dockerfile.dockerignore`, which keeps `.git`, the docs, the tests and every `node_modules` out of the build.

Each `Dockerfile` has two stages on the same Node.js image.

1. **The build stage** installs pnpm at the version that `package.json` pins, installs from the lockfile, compiles the shared packages, and then runs `pnpm deploy --prod`. That command writes one self-contained folder: the app with its production dependencies only.
2. **The final stage** takes the current Alpine packages, removes npm, copies that folder in, and switches to the user `node`.

The web app's build stage has one more step. Next.js keeps a few modules outside its bundle, such as the logger, and links to them from `.next/node_modules` by a path relative to where it was built. So the web app is built inside a deployed copy of itself, where those paths are the ones the image has.

Inside that copy the build script runs through Node.js itself, with `node --run build`, and not through pnpm. pnpm installs a folder once more before it runs a script there, and the copy does not carry this repo's settings. In a product, where our own packages come from npm, that second install failed for a day after each of our releases: the copy did not know that `@zigordev/*` is exempt from pnpm's one-day wait. `pnpm deploy` has already installed the copy, under the settings of the repo, so nothing is skipped.

| Image    | Size as stored and sent | Built for |
| -------- | ----------------------- | --------- |
| `cv-api` | 79 MB                   | arm64     |
| `cv-web` | 167 MB                  | arm64     |

## How it reaches production

`.github/workflows/ci.yml` runs four jobs. On a pull request, the pipeline and its gate `check`: once for each push and once for each edit of its title, its description or its labels, in two queues, so that neither run stops the other. On a merge to `main`, also Publish, which builds both images for arm64, pushes them as `ghcr.io/zigordev/<app>:<commit>` and attests them, and then Deploy, which verifies the images, asks the host to run the commit, and waits until `https://cv.zigordev.com/health` names it from outside, or rolls back, as [the deploy page](docs/cloud-first-deploy.md) says. [Delivery](https://github.com/zigordev/toolkit/blob/main/docs/handbook/delivery.md) explains each step, and the four things a product needs before its first deploy.

The three workflows are `toolkit`'s, pinned to one commit of it, and Renovate moves all three together.

## The contract test

Every app on the platform keeps twelve promises, and [the platform page](https://github.com/zigordev/toolkit/blob/main/docs/handbook/the-platform.md) lists them. The first six are checked on the images themselves, and promise 7 on the compose files and on each app that the ingress routes:

```bash
pnpm check:contract
```

It builds both images, starts them once more under the name `cv-contract`, on a network of their own, and holds each app to the promises with `zigordev contract`. It first reads `compose.yaml` and `compose.production.yaml` together, as the host does, and checks the rules of the deploy and the backup that [Delivery](https://github.com/zigordev/toolkit/blob/main/docs/handbook/delivery.md) lists. A product that already runs at `cv.localhost` is not touched. It takes about half a minute once the images are built, and it needs Docker running, but not the shared services. This is its output on 2026-12-22:

```text
the compose files
  kept    7  compose.yaml names the product cv, which is its project's name on the host
  kept    7  our images and their OTEL_SERVICE_VERSION follow VERSION: ghcr.io/zigordev/cv-api and ghcr.io/zigordev/cv-web
  kept    7  every other image is pinned by its digest: postgres
  kept    7  every long-running service restarts unless stopped, and a job never does
  kept    7  cv-api and cv-web drain before they stop: no fixed name or port, /tmp in memory, and the pre-stop hook of docker-rollout
  kept    7  .env.production.example names 3 secrets, with no value, and the compose files use no other
  kept    7  compose.production.yaml routes cv-api and cv-web to cv.zigordev.com
  kept    7  cv-postgres carries the label com.zigordev.backup: postgres, so the backup on the host finds it
cv-api
  kept    1  an arm64 image that runs as the user 1000:1000
  kept    2  without its settings it stops at once, with code 1
  kept    3  it listens on the port in PORT, and answers GET /health with 200 and its version local
  kept    4  7 lines, all JSON, with nothing a visitor sent
  kept    5  traces and metrics reached the agent under the name cv-api
  kept    6  it stopped 1.4 s after a SIGTERM with code 0, and answered the request it had begun
  kept    7  its health check fails while /tmp/drain exists, and passes again once it is gone
cv-web
  kept    1  an arm64 image that runs as the user 1000:1000
  kept    2  without its settings it stops at once, with code 1
  kept    3  it listens on the port in PORT, and answers GET /health with 200 and its version local
  kept    4  6 lines, all JSON, with nothing a visitor sent
  kept    5  traces and metrics reached the agent under the name cv-web
  kept    6  it stopped 1.4 s after a SIGTERM with code 143, and answered the request it had begun
  kept    7  its health check fails while /tmp/drain exists, and passes again once it is gone
cv-api-migrate, a job
  kept    1  it ended with code 0 before cv-api started
  kept    2  4 lines, all JSON
zigordev contract: 2 apps keep promises 1 to 7, the compose files keep promise 7, and 1 job keeps promises 1 and 2
```

The pipeline runs the same script on every pull request, in a job named Contract, on an arm64 machine. [The developer setup](https://github.com/zigordev/toolkit/blob/main/packages/dev/README.md) says what the command does to see each promise.

## What is left for later

- **What a failed email changes:** the API logs `email.failed`, and nothing more. The contact form answers before the email leaves, so a visitor never hears of a failure.
- **The logo in the emails:** the web app serves `/logo/email.png`, and the email layout of `@zigordev/email` does not show it yet.

## Known limits

- The web app's duration metric has no route, and the first span of a request is named by its method only. Next.js names the route on a span of its own, one level down.
- The web app loses its last seconds of telemetry at each stop, and exits with code 143, because Next.js ends the process itself on a SIGTERM.
- More than half of the web image is Next.js. Its compiler alone is 87 MB unpacked, and a running app does not use it.
