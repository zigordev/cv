# What a user can do with Cv

This page describes every part of Cv as the people who use it see it, screen by screen and flow by flow. Its users are visitors: the CV holds no accounts, as [record 0002](adr/0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md) says. Every page exists in English and in Spanish, and follows the device's light or dark setting.

For now the CV has one page of its own, a start page that waits for the CV itself. Its pages arrive step by step, each in a pull request of its own.

Every pull request that changes what a person can see or do changes this page too, so it always describes the app as it works.

## A visitor

| Flow                   | Where                                                                            | What happens                                                                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open the page          | <https://cv.zigordev.com>, or <http://cv.localhost> on the laptop                | The top bar shows the logo, the name and the language selector. The page names the CV and says that its pages arrive here step by step                                                  |
| Change the language    | The language selector in the top bar                                             | English or Spanish, each named in its own language. Each is a link to the same page in that language: English at `/`, Spanish at `/es`. A link someone shares opens in its own language |
| Open a missing page    | Any address the CV does not have, such as `/no-such-page`                        | A page that says so in the address's language, with a link to the start page. The answer's status is 404                                                                                |
| Find the tab           | The browser's tab, a bookmark, or the home screen of a phone that saved the page | The logo marks it                                                                                                                                                                       |
| Share a page           | A page's address, pasted into a chat or a social site                            | The preview shows the logo as the page's picture                                                                                                                                        |
| Ask whether it is well | `/health` at the same address                                                    | JSON with `status`, the service's name, the `version` that runs, and the state of what it needs                                                                                         |

## The API

The API has no route of its own yet. At `/api/v1/docs` it shows its OpenAPI pages, which list none. Any other address under `/api` answers 404, as a problem in the platform's format: `type`, `title`, `status`, `detail`, `instance`, and a stable `code` with its `params`. The contact form brings its first route.

## Critical paths

The start page in both languages and the health route are the critical paths.

- The API's start, health route and stop are tested on a real PostgreSQL, and as a process of its own.
- The web app's routes are tested on their own and as the built server.
- The browser tests click through the language selector in Chromium, as a person would, and then open every page in English and Spanish, in light and in dark, with axe and the content security policy.
- The journey, `apps/cv-web/journeys/start.test.ts`, opens the start page against the containers, turns it Spanish, and fails a page above the speed budget.
