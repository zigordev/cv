# What a user can do with Cv

This page describes every part of Cv as the people who use it see it, screen by screen and flow by flow. Its users are a visitor, a person who signs up and keeps notes, and a caller of its API with a key. Every page exists in English and in Spanish, and follows the person's light or dark setting.

Every pull request that changes what a person can see or do changes this page too, so it always describes the app as it works.

## A visitor

| Flow                   | Where                                                                            | What happens                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Open the page          | <https://cv.zigordev.com>, or <http://cv.localhost> on the laptop                | The top bar shows the logo and the name. The page shows the greeting that the API returns, or says that the API does not answer |
| Find the tab           | The browser's tab, a bookmark, or the home screen of a phone that saved the page | The logo marks it                                                                                                               |
| Share a page           | A page's address, pasted into a chat or a social site                            | The preview shows the logo as the page's picture                                                                                |
| Ask whether it is well | `/health` at the same address                                                    | JSON with `status`, the service's name, the `version` that runs, and the state of what it needs                                 |

## A person with an account

| Flow                   | Where                                | What happens                                                                                                                                                                                       |
| ---------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign up                | `/sign-up`                           | An email and a password. An email to confirm the address arrives from `no-reply@zigordev.com`, in the language the browser asks for                                                                |
| Confirm the address    | The button in that email             | Confirms the address and signs the person in                                                                                                                                                       |
| Sign in                | `/sign-in`                           | With the password, Google or a passkey. A person who turned on two-factor goes on to `/two-factor`, for the authenticator's code or a backup code                                                  |
| Look after the account | `/account`                           | Add a passkey, turn on two-factor, sign out, or delete the account, which an email confirms. The account's notes go with it                                                                        |
| Keep notes             | `/notes`                             | The person's own notes, newest first, under tiles that count the open and the done ones, with a search on the titles, a filter on open or done, and "Show more" for the next page                  |
| See changes at once    | `/notes`, open in two windows        | A note written, changed or deleted in one window shows in the other within a few seconds, without a reload                                                                                         |
| Write a note           | `/notes/new`                         | A title and a text                                                                                                                                                                                 |
| Change a note          | `/notes/{noteId}`                    | The same form, with the box "Done", and a delete that asks once more. Another person's note answers 404                                                                                            |
| Choose light or dark   | The account menu in the top bar      | System, Light or Dark, kept in the cookie `cv.mode`. System follows the device's setting                                                                                                           |
| Change the language    | The language selector in the top bar | English or Spanish, each named in its own language. Each is a link to the same page in that language: English at `/notes`, Spanish at `/es/notes`. A link someone shares opens in its own language |

Someone who tries to sign up with an address that already has an account gets no error on the page. The owner of the address gets an email instead, at most once in ten minutes.

On `/notes`, "New note" sits at the end of the page's title. Before the first note, the page says that there are no notes yet where the list would be. A search or a filter that finds nothing says that no note matches, and suggests another search or all the notes.

## A caller of the API

A caller signs in with an API key in `Authorization: Bearer <key>`. Each key has scopes: `notes:read` to read, and `notes:write` to change. In production the keys' digests live in the secret `CV_API_KEYS`, which the owner sets. A person who is signed in reaches the same routes with the session's cookie, and only their own notes.

| Flow                     | Request                         | Answer                                                                                                                          |
| ------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Read the greeting        | `GET /api/v1/hello`             | 200 with a message, with no key                                                                                                 |
| Read who is signed in    | `GET /api/v1/me`                | 200 with the person's id, name and email, and whether the email is confirmed. 401 without a key or a session, and 403 for a key |
| List notes               | `GET /api/v1/notes`             | 200 with a page of notes, filtered by `status` and `q`, sorted and paged                                                        |
| Write a note             | `POST /api/v1/notes`            | 201 with the note and its `Location`                                                                                            |
| Read one note            | `GET /api/v1/notes/{noteId}`    | 200 with the note, or 404                                                                                                       |
| Change a note            | `PATCH /api/v1/notes/{noteId}`  | 200 with the changed note, or 404                                                                                               |
| Delete a note            | `DELETE /api/v1/notes/{noteId}` | 204, or 404                                                                                                                     |
| Read the API's own pages | `GET /api/v1/docs`              | The OpenAPI pages, with every request and every error                                                                           |

Every error is a problem in the platform's format: `type`, `title`, `status`, `detail`, `instance`, and a stable `code` with its `params`.

## Critical paths

Sign-up with its email, sign-in, the notes pages, and the health route are the critical paths.

- Every sign-in path runs against a real PostgreSQL and a real Kafka in `apps/cv-api/src/features/account/sign-in.db.test.ts`, with a stand-in for the notifications service. It also checks that a person reaches only the notes they wrote.
- The API's routes are tested on a real PostgreSQL, and the web app's routes on their own and as the built server.
- The browser tests click through every form in Chromium, as a person would, and then open every page in English and Spanish, in light and in dark, with axe and the content security policy.
- The journey, `apps/cv-web/journeys/notes.test.ts`, signs in, writes a note and signs out against the containers, and fails a page above the speed budget.
