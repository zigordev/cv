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

On the host, the deploy reads `compose.yaml`, `compose.production.yaml` and `.env.production.example` from `main`. It starts PostgreSQL, runs the job `cv-api-migrate` once, and then replaces each app with docker-rollout, which waits for the new container's health check and drains the old one.

## What production needs, once

None of these is in this repo, and each one waits for the owner.

| What                                                                                                                                                                                                   | Who                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| The repo's settings, its ruleset with `check` required, and the alerts that switch on the dependency graph, in `platform/infra/github`                                                                 | The platform session, with the owner's approval of the plan |
| The deploy target `cv` in `platform/infra/products.json`, which brings its command, its role, the environment `production` and the address                                                             | The platform session, with the owner's approval of the plan |
| The Deploy job in `.github/workflows/ci.yml`, with `target: cv` and `health-url: https://cv.zigordev.com/health`, after the deploy target exists                                                       | A pull request here                                         |
| The repo secret `AWS_ACCOUNT_ID`                                                                                                                                                                       | The owner, in the repo's settings                           |
| `/cv/POSTGRES_PASSWORD`, `/cv/CV_API_DATABASE_PASSWORD`, `/cv/CV_API_KEYS` and `/cv/KAFKA_PASSWORD` in AWS Parameter Store, as SecureString, with the commands [below](#the-values-in-parameter-store) | The owner                                                   |
| The Kafka user `cv-api`, its four topics and its rules on every broker, in `platform`'s `KAFKA_SETUP`                                                                                                  | The platform session, with the owner's approval of the plan |
| The entry of `cv-api` in the notifications service's `producers.json`, after the topics exist in production                                                                                            | A session in `notifications`                                |
| Both image packages made public, after the first publish, if GitHub created them as private                                                                                                            | The owner, in each package's settings                       |

Sign-in stays off in production, as in the template, until the CV's pages need it. Turning it on adds `AUTH_SECRET` and `AUTH_URL` to the API, and a secret to this list.

## The values in Parameter Store

The host reads each name of `.env.production.example` from Parameter Store under `/cv/<NAME>`, and refuses to deploy while one is missing. The owner stores them with the profile `platform-ops`. Each command below makes the value without showing it, and a secret is never typed by hand.

The two passwords are 64 hexadecimal characters, which stay valid inside a database address:

```bash
aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/POSTGRES_PASSWORD --value "$(openssl rand -hex 32)"
```

```bash
aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/CV_API_DATABASE_PASSWORD --value "$(openssl rand -hex 32)"
```

Set both before the first deploy, and leave them: PostgreSQL keeps the first password it was started with.

`CV_API_KEYS` is a JSON list of keys, and the API stops at its start when the value is not JSON. So jq writes the list into a file and checks it, and the AWS CLI reads the file, with no quoting by the shell in between. An empty list lets no caller in, while the pages and the greeting work:

```bash
jq -n '[]' > keys.json && jq -e 'type == "array"' keys.json && aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --overwrite --name /cv/CV_API_KEYS --value file://keys.json && rm keys.json
```

The Kafka password signs the API in to the broker as `cv-api`. The shared services read the same parameter to make that user, so it is stored before the merge in `platform` that adds the user:

```bash
aws ssm put-parameter --profile platform-ops --region eu-west-1 --type SecureString --name /cv/KAFKA_PASSWORD --value "$(openssl rand -base64 48 | tr -d '/+=' | cut -c1-48)"
```

A changed secret reaches the apps with the next deploy.

## Looking after it

| You want to                       | Do this                                                                                                                                                                    |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Know which version runs           | Open <https://cv.zigordev.com/health>. `version` is the commit                                                                                                             |
| See a deploy                      | Open the run of the merge on GitHub. Its summary names the commit, the version before it and the result                                                                    |
| Read the logs, traces and metrics | Grafana Cloud, under the services `cv-api`, `cv-api-migrate` and `cv-web`                                                                                                  |
| Undo a bad version                | A version that answers wrongly from outside is rolled back by the deploy itself. To undo one that answers well, revert its pull request: the revert deploys like any merge |
| Change a secret                   | The owner sets the new value in Parameter Store. The next deploy reads it                                                                                                  |
| Run a deploy again by hand        | Only with the owner's yes                                                                                                                                                  |
