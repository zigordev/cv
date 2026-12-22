# What a user can do with Cv

This page describes every part of Cv as the people who use it see it, screen by screen and flow by flow. Its users are visitors: the CV holds no accounts, as [record 0002](adr/0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md) says. Every page exists in English, Spanish and Basque, and follows the device's light or dark setting, in the CV's own colours: its accent is ink, near-black on the light page and near-white on the dark one. Its tab icon sits on a tile of the same dark ink. The Basque texts are a first draft that the owner corrects before the CV goes live, as [record 0003](adr/0003-the-cv-speaks-basque-too.md) says.

The home page holds the whole CV. The case studies, the contact form and the PDF arrive later, each in a pull request of its own, and each adds its buttons to the home page.

Every pull request that changes what a person can see or do changes this page too, so it always describes the app as it works.

## A visitor

| Flow                   | Where                                                                                                     | What happens                                                                                                                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open the CV            | <https://cv.zigordev.com>, or <http://cv.localhost> on the laptop                                         | The top bar shows the owner's photo, 32 px and round, beside the name, which goes back to the home page. The hero shows the role, the statement, the summary and a big search bar. Below it come Experience, Projects, Skills, Education, Languages and, at the end, Contact |
| Move between the parts | From 900 px, the four links in the middle of the top bar. Below 900 px, the bar that floats at the bottom | The links jump to Experience, Projects, Skills and Contact. Below 900 px the bottom bar holds Experience, Projects, Contact and Search, and marks the part being read                                                                                                        |
| Search the CV          | The big search bar in the hero. Below 900 px, Search in the bottom bar opens it as a sheet                | With nothing typed, it offers the parts to go to. Typed words find the jobs, projects, skill groups and studies that hold them, with or without accents, and mark the words found. Choosing one scrolls to it and moves the focus there. A search that finds nothing says so |
| Read a job             | Experience                                                                                                | A timeline of the five jobs, newest first: the dates, the role, the company and place, a summary and the main points                                                                                                                                                         |
| Read a project         | Projects                                                                                                  | A card per project: its kind, its name, whether it is live, what it does and what it is built with                                                                                                                                                                           |
| Reach the owner        | Contact, at the end of the home page                                                                      | One line about getting in touch, and the GitHub profile. The contact form and the PDF come with their own pull requests                                                                                                                                                      |
| Change the language    | The language selector in the top bar, shown as its icon alone below 600 px                                | English, Spanish or Basque, each named in its own language. Each is a link to the same page in that language: English at `/`, Spanish at `/es`, Basque at `/eu`. A link someone shares opens in its own language                                                             |
| Open a missing page    | Any address the CV does not have, such as `/no-such-page`                                                 | A page that says so in the address's language, with a link to the home page. The answer's status is 404. The bars and the search work there too, and a part chosen in the search opens on the home page                                                                      |
| Find the tab           | The browser's tab, a bookmark, or the home screen of a phone that saved the page                          | The logo marks it, and the tab reads "Zigor López — Product engineer"                                                                                                                                                                                                        |
| Share a page           | A page's address, pasted into a chat or a social site                                                     | The preview shows the logo as the page's picture, never the photo                                                                                                                                                                                                            |
| Ask whether it is well | `/health` at the same address                                                                             | JSON with `status`, the service's name, the `version` that runs, and the state of what it needs                                                                                                                                                                              |

Search engines read a ProfilePage block on the home page: the name, the role, the summary and the GitHub profile, with no photo and no contact detail.

The photo comes from the server, at `/photo`. The deploy copies the owner's file there, and the web app reads it from the path in `PHOTO_FILE`. Without that setting, as on the laptop and in every test, a neutral stand-in shows instead. The photo never appears in the share picture, the PDF or the search markup.

## The API

The API has no route of its own yet. At `/api/v1/docs` it shows its OpenAPI pages, which list none. Any other address under `/api` answers 404, as a problem in the platform's format: `type`, `title`, `status`, `detail`, `instance`, and a stable `code` with its `params`. The contact form brings its first route.

## Critical paths

The home page in its three languages, its search, and the health route are the critical paths.

- The API's start, health route and stop are tested on a real PostgreSQL, and as a process of its own.
- The web app's routes are tested on their own and as the built server.
- The browser tests click through the language selector, the search and the bottom bar in Chromium, as a person would. Then the page check opens every page in English, Spanish and Basque, in light and in dark, with axe and the content security policy, and draws the top bar at every width from 320 to 1440 px in each language, failing on any overlap.
- The journey, `apps/cv-web/journeys/start.test.ts`, opens the home page against the containers, searches a word and jumps to it, turns the page Spanish and then Basque, and fails a page above the speed budget.
