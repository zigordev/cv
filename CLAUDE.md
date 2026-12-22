# cv

The CV on the zigordev platform: an API on its own PostgreSQL and a web app, with no phone app, made on 2026-12-22 from toolkit's product template at v1.98.0. The template's sample is gone: the web app shows the CV on one home page in English, Spanish and Basque, and the API answers its health route and the contact form's route, which emails the owner. The home page offers the CV as a PDF, which the image's build prints. The case studies and the contact page arrive step by step, and it is not deployed yet. Records 0001 to 0005 in `docs/adr/` say why it is this way. The core rules in `.claude/rules/core.md` apply here as everywhere.

## Where things live

| Path                       | What it holds                                                                                                                                                                                                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/cv-api`              | The API on `@zigordev/api`, with the contact form's route in `src/features/contact-messages/` and its email saved in `src/generated/`: its flags in `flags.json`, its migrations in `drizzle/`, its `openapi.json`, the consumer of its emails' outcomes, its image               |
| `apps/cv-web`              | The web app on Next.js: the CV's home page on the design system, its texts in `messages/` with the inlang project, the PDF's print page and rules in `src/print/`, the script that prints it in `print/`, its page check in `browser/`, its journey in `journeys/`, and its image |
| `logo/`                    | The shape of the logo, `mark.svg`, still the template's sample, and the record of the files `zigordev logo` made from it                                                                                                                                                          |
| `compose.yaml`             | The whole product as it runs everywhere. `compose.local.yaml` and `compose.production.yaml` hold only the differences                                                                                                                                                             |
| `compose.test.ts`          | The test that holds the compose files and the Dockerfiles to the container rules                                                                                                                                                                                                  |
| `.env.production.example`  | The names of production's secrets. The values live in Parameter Store under `/cv/<NAME>`                                                                                                                                                                                          |
| `.github/workflows/ci.yml` | The caller of toolkit's pipeline and publish workflows, pinned to one commit of toolkit. The Deploy job comes once `platform` has the deploy target `cv`                                                                                                                          |
| `.claude/`                 | The shared rules, skills, hooks and permissions. `zigordev sync` writes them                                                                                                                                                                                                      |
| `docs/`                    | The standard docs and the decision records                                                                                                                                                                                                                                        |

## Commands

- `pnpm install` installs the dependencies and the git hooks.
- `pnpm check` runs what CI runs: lint, build, type check, and tests with coverage. Docker has to run, because the API's tests start a real PostgreSQL and a real Kafka. With OrbStack, put `DOCKER_HOST="unix://$HOME/.orbstack/run/docker.sock"` before the command.
- `pnpm check:quick` runs the same without coverage and without the tests that need a container. The push hook runs it.
- `pnpm local:up` starts the shared services and the product in containers, at `http://cv.localhost`. `pnpm local:down` stops the product only.
- `pnpm dev api` or `pnpm dev web` runs that one app on this Mac with hot reload, beside the containers.
- `pnpm check:contract` builds both images and holds them, and the compose files, to the platform contract.
- `pnpm --dir apps/cv-web pdf` prints the PDF in the three languages into `apps/cv-web/pdf/`, reads each file back, and fails on a broken rule.
- `pnpm build && pnpm test:browser` prints the PDF, then runs the web app's browser tests, which cover every `*.client.tsx` against the floor, and then the page check, which opens every page in Chromium in its three languages and both colour schemes, and draws the top bar at every width from 320 to 1440 px, with axe. The pipeline's Browser job runs both on every pull request.
- `pnpm test:journeys` walks the web app's journey in Chromium against the containers that `pnpm local:up` starts: it opens the home page, searches a word and jumps to it, turns the page Spanish and Basque, fails a page above the speed budget, and downloads the Basque PDF from the hero. The pipeline's Journeys job runs it on every pull request.
- `pnpm --dir apps/cv-api run db:generate --name <change>` writes the SQL of a change to the API's schema. `run openapi` rewrites its `openapi.json`, and `run emails` renders the contact form's email into `src/generated/emails.ts`. A test fails while either file and the code differ.
- `pnpm exec zigordev check` runs the rules a machine can check, and `pnpm exec zigordev sync` copies the shared files again.

## Rules of this repo

- The CV has no phone app (record 0001), and holds no accounts (record 0002): no sign-in, no API keys and no routes for phones.
- A contact message is personal data. The CV keeps no table of messages, and no log line, metric or trace holds a visitor's name, address or words (record 0005).
- The repo keeps the template's shape. A new slice of the template arrives as one pull request that copies it in, and a change that the template should have too goes to toolkit first.
- Once the Deploy job exists, a merge to `main` deploys. A change that should not be live yet ships behind a flag with a removal date.
- A new secret is a new line `NAME=` in `.env.production.example`, and its value is the owner's to store in Parameter Store before the merge that needs it.
- The PostgreSQL of this product listens on `127.0.0.1:5436` on the laptop, beside the template's on 5433, the playground's on 5434 and notifications' on 5435.
- The PDF is printed from the texts in every build, and git never holds it (record 0004). The print page embeds only the fixed Mona Sans, `@fontsource/mona-sans`, because Chromium prints the variable font as Type 3 fonts.
- The owner's photo never enters git or an image. The plan keeps it in a private S3 bucket, and the deploy copies it onto the server. The web app serves it at `/photo` from the path in `PHOTO_FILE`, and a neutral stand-in without it.
- Browser monitoring sends from every page to `/rum`, which platform routes to Alloy's Faro receiver. A new interaction joins `apps/cv-web/src/lib/interactions.ts` in the pull request that records it.
- A text of the web app changes in `messages/en.json`, `messages/es.json` and `messages/eu.json` together. The Basque is a draft that the owner corrects in Fink, as record 0003 says. A commit that changes only files in `messages/` may come from Fink, the translators' editor, and keeps its translator as author.
- A shared file is changed in toolkit, never here. `pnpm check` fails while a copy differs.
