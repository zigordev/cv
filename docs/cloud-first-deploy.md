# How the CV reaches production

The CV is not deployed yet. Its pipeline checks every pull request and publishes both images on every merge to `main`. Once production has what this page lists, every green merge to `main` deploys it to <https://cv.zigordev.com>, with no manual step. This page says how, what production needs once, and how to look after it. The handbook page [Delivery](https://github.com/zigordev/toolkit/blob/main/docs/handbook/delivery.md) explains every step in depth.

## The path of a merge

```mermaid
flowchart LR
  merge["Merge to main"] --> check["check: the pipeline"]
  check --> publish["Publish: both images, built and attested"]
  publish --> deploy["Deploy, still to come: verified, then sent to the host"]
  deploy --> host["The host runs the new version"]
  host --> outside["https://cv.zigordev.com/health names the commit"]
```

| Job                   | What it does                                                                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| check                 | toolkit's pipeline: `pnpm check`, the title, the dependencies, the code scan, the browser tests, the journey, and the contract on both built images                    |
| Publish               | Builds `ghcr.io/zigordev/cv-api` and `ghcr.io/zigordev/cv-web` for arm64 under the commit, and records how each was built                                              |
| Deploy, still to come | Verifies both records, asks the host through AWS Systems Manager to run the commit, waits for `version` to be the commit from outside, and rolls back when it never is |

The workflows are toolkit's, pinned to one commit of it in `.github/workflows/ci.yml`. Renovate proposes each new version of toolkit.

On the host, the deploy reads `compose.yaml`, `compose.production.yaml` and `.env.production.example` from `main`. Because `cv-web` binds the folder `files` beside them, read-only at `/files`, it first copies the CV's files from the platform's private bucket into that folder: the owner's photo. It starts PostgreSQL, runs the job `cv-api-migrate` once, and then replaces each app with docker-rollout, which waits for the new container's health check and drains the old one.

## What production needs, once

None of these is in this repo, and each one waits for the owner.

| What                                                                                                                                                                                                                              | Who                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| The repo's settings, its ruleset with `check` required, and the alerts that switch on the dependency graph, in `platform/infra/github`                                                                                            | The platform session, with the owner's approval of the plan |
| The deploy target `cv` in `platform/infra/products.json`, with `"files": true`, which brings its command, its role, the environment `production`, the address and the right to read its files                                     | The platform session, with the owner's approval of the plan |
| The Deploy job in `.github/workflows/ci.yml`, with `target: cv` and `health-url: https://cv.zigordev.com/health`, after the deploy target exists                                                                                  | A pull request here                                         |
| The repo secret `AWS_ACCOUNT_ID`                                                                                                                                                                                                  | The owner, in the repo's settings                           |
| A workspace `cv` in the Claude Console, with a monthly spend limit, credits on its organization, and an API key made in that workspace, as [below](#asks-key)                                                                     | The owner, in the Claude Console                            |
| `/cv/POSTGRES_PASSWORD`, `/cv/CV_API_DATABASE_PASSWORD`, `/cv/KAFKA_PASSWORD`, `/cv/CONTACT_INBOX` and `/cv/ANTHROPIC_API_KEY` in AWS Parameter Store, as SecureString, with the commands [below](#the-values-in-parameter-store) | The owner                                                   |
| The owner's photo, `cv/photo.webp` in the platform's bucket `zigordev-platform-product-files`, with the command [below](#the-photo)                                                                                               | The owner                                                   |
| The Kafka user `cv-api`, its four topics and its rules on every broker, in `platform`'s `KAFKA_SETUP`                                                                                                                             | The platform session, with the owner's approval of the plan |
| The entry of `cv-api` in the notifications service's `producers.json`, after the topics exist in production                                                                                                                       | A session in `notifications`                                |
| Both image packages made public, after the first publish, if GitHub created them as private                                                                                                                                       | The owner, in each package's settings                       |

The CV holds no accounts, so it has no sign-in secret and gives out no API keys, as [record 0002](adr/0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md) says. It holds one key of another service: Anthropic's, with which Ask asks Claude, as [record 0006](adr/0006-ask-answers-from-the-cv-through-anthropics-api-and-keeps-no-question.md) says.

## The values in Parameter Store

The host reads each name of `.env.production.example` from Parameter Store under `/cv/<NAME>`, and refuses to deploy while one is missing. The owner stores them with the profile `platform-ops`. Each password below is made by its command without being shown, and never typed by hand.

The two passwords are 64 hexadecimal characters, which stay valid inside a database address:

```bash
aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/POSTGRES_PASSWORD --value "$(openssl rand -hex 32)"
```

```bash
aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/CV_API_DATABASE_PASSWORD --value "$(openssl rand -hex 32)"
```

Set both before the first deploy, and leave them: PostgreSQL keeps the first password it was started with.

The Kafka password signs the API in to the broker as `cv-api`. The shared services read the same parameter to make that user, so it is stored before the merge in `platform` that adds the user:

```bash
aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/KAFKA_PASSWORD --value "$(openssl rand -base64 48 | tr -d '/+=' | cut -c1-48)"
```

The contact form's inbox is the address that gets the form's messages. It is no secret, but it is personal data, so it lives here and never in git. The command asks for the address, so that it stays out of the shell's history:

```bash
read -r "inbox?The address for the contact form's messages: " && aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/CONTACT_INBOX --value "$inbox"
```

A plus address, such as `name+cv@gmail.com`, reaches the same Gmail inbox, and lets a filter label the CV's messages by their recipient. The subject, "New message from your CV", works for a filter too.

### Ask's key

Ask's key comes from the Claude Console, at <https://platform.claude.com>, which is apart from a claude.ai account. The API has no free tier: its organization needs credits, bought under Billing, from $5.

1. Make a workspace named `cv`, so that Ask's key, usage and spending stay apart from anything else.
2. Give the workspace a monthly spend limit above `ASK_MONTHLY_BUDGET_USD`, with room for a test of the models, such as $15. It stops Ask's spending should the app's own cap ever fail.
3. Make an API key in that workspace, named `cv-api-production`. The Console shows it once.
4. Store it with this command, which asks for the key without showing it, so that it stays out of the screen and the shell's history:

```bash
read -rs "key?The Anthropic key for Ask: " && aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/ANTHROPIC_API_KEY --value "$key"
```

The host refuses to deploy while the key is missing, like every name in `.env.production.example`. With the key in place, Ask answers from the first deploy, because the flag `cv-ask` is on.

A changed secret reaches the apps with the next deploy.

## The photo

The home page shows the owner's photo from `/photo`: a 192 × 192 WebP of a few kilobytes. It never enters git or an image. It lives in the platform's private bucket `zigordev-platform-product-files` as `cv/photo.webp`, as platform's [record 0043](https://github.com/zigordev/platform/blob/main/docs/adr/0043-a-products-private-files-live-in-a-bucket-that-each-deploy-copies-to-the-host.md) says. Each deploy copies it into the folder `files` of the version it starts, and `cv-web` reads it there, at `/files/photo.webp`, the path in `PHOTO_FILE`. Without the file, the neutral stand-in shows.

The owner signs in with `aws sso login --profile platform-ops`, then uploads the file from the folder that holds it:

```bash
aws s3 cp photo.webp s3://zigordev-platform-product-files/cv/photo.webp --profile platform-ops --region eu-west-1
```

The bucket keeps no old versions, so keep the original elsewhere. A new photo, or one taken down, reaches the site at the next deploy. The platform's [A product's files](https://github.com/zigordev/platform/blob/main/docs/cloud-first-deploy.md#a-products-files) lists the commands to see what the bucket holds and to take a file down.

## Looking after it

| You want to                       | Do this                                                                                                                                                                           |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Know which version runs           | Open <https://cv.zigordev.com/health>. `version` is the commit                                                                                                                    |
| See a deploy                      | Open the run of the merge on GitHub. Its summary names the commit, the version before it and the result                                                                           |
| Read the logs, traces and metrics | Grafana Cloud, under the services `cv-api`, `cv-api-migrate` and `cv-web`                                                                                                         |
| Undo a bad version                | A version that answers wrongly from outside is rolled back by the deploy itself. To undo one that answers well, revert its pull request: the revert deploys like any merge        |
| Change the photo                  | Upload the new file over the old one, as in [The photo](#the-photo). The next deploy copies it                                                                                    |
| Change a secret                   | The owner sets the new value in Parameter Store. The next deploy reads it                                                                                                         |
| See what Ask spends               | Grafana's counter `cv.ask.cost`, the table `ask_spending`, one row a month, or the usage of the workspace `cv` in the Claude Console                                              |
| Stop Ask at once                  | Lower the spend limit of the workspace `cv` in the Claude Console, or disable its key there. Ask then answers that Claude could not answer, until the limit or the key comes back |
| Switch Ask off                    | A pull request that sets the default of `cv-ask` to `off` in both apps' `flags.json`. The search then shows nothing of Ask, and it and the contact form go on working             |
| Run a deploy again by hand        | Only with the owner's yes                                                                                                                                                         |
