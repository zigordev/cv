# Decision records

Each significant decision about this repo gets one short record: the context, the decision, its consequences and the alternatives that were not taken. A record is written for a reader who was not there.

The records are numbered from 0001. An accepted record is never edited: a new record supersedes it by naming it, and this index then marks the old one as superseded.

The decisions that shape the whole platform are not here. They are recorded once, [in toolkit](https://github.com/zigordev/toolkit/blob/main/docs/adr/README.md). A record here that follows from one there names it and does not repeat it.

To add one, use the `write-decision-record` skill, or copy [its template](../../.claude/skills/write-decision-record/template.md) to `NNNN-short-title.md` with the next free number, and add a row here in the same pull request.

| #                                                                                        | Decision                                                                  | Date       | Status                                             |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------- | -------------------------------------------------- |
| [0001](0001-the-cv-starts-from-the-templates-api-and-web-app.md)                         | The CV starts from the template's API and web app                         | 2026-12-22 | accepted, partly superseded by 0002                |
| [0002](0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md)              | The CV holds no accounts, and none of the template's examples             | 2026-12-22 | accepted                                           |
| [0003](0003-the-cv-speaks-basque-too.md)                                                 | The CV speaks Basque too                                                  | 2026-12-22 | superseded by 0015                                 |
| [0004](0004-the-cv-prints-its-pdf-from-its-texts-while-the-image-is-built.md)            | The CV prints its PDF from its texts while the image is built             | 2026-12-22 | accepted                                           |
| [0005](0005-the-contact-form-emails-each-message-to-the-owner-and-the-cv-stores-none.md) | The contact form emails each message to the owner, and the CV stores none | 2026-12-22 | accepted                                           |
| [0006](0006-ask-answers-from-the-cv-through-anthropics-api-and-keeps-no-question.md)     | Ask answers from the CV through Anthropic's API, and keeps no question    | 2026-12-23 | accepted, partly superseded by 0007                |
| [0007](0007-ask-answers-with-claude-sonnet-5-6-and-spends-at-most-5-dollars-a-month.md)  | Ask answers with Claude Sonnet 5.6, and spends at most $5 a month         | 2026-12-23 | accepted                                           |
| [0008](0008-browser-monitoring-sends-browser-errors-too-and-asks-no-consent.md)          | Browser monitoring sends browser errors too, and asks no consent          | 2026-12-23 | accepted                                           |
| [0009](0009-the-big-bar-only-asks-claude-and-the-top-bar-leads-through-the-cv.md)        | The big bar only asks Claude, and the top bar leads through the CV        | 2026-12-23 | accepted, partly superseded by 0010, 0012 and 0016 |
| [0010](0010-the-top-bar-holds-the-pdf-the-message-and-the-profiles.md)                   | The top bar holds the PDF, the message and the profiles                   | 2026-12-24 | accepted, partly superseded by 0012 and 0016       |
| [0011](0011-a-job-leads-with-the-kind-of-work-and-ends-with-its-stack.md)                | A job leads with the kind of work, and ends with its stack                | 2026-12-24 | accepted                                           |
| [0012](0012-ask-sits-in-the-top-bar-which-holds-no-links-to-the-parts.md)                | Ask sits in the top bar, which holds no links to the parts                | 2026-12-24 | accepted, partly superseded by 0016                |
| [0013](0013-a-projects-page-shows-how-it-works-and-what-each-piece-is-for.md)            | A project's page shows how it works, and what each piece is for           | 2026-12-27 | accepted, partly superseded by 0014 and 0016       |
| [0014](0014-a-projects-page-goes-straight-to-how-it-works.md)                            | A project's page goes straight to how it works                            | 2026-12-28 | accepted                                           |
| [0015](0015-the-cv-speaks-english-and-spanish-only.md)                                   | The CV speaks English and Spanish only                                    | 2026-12-29 | accepted                                           |
| [0016](0016-the-projects-stand-on-the-first-screen-as-layers-in-cobalt.md)               | The projects stand on the first screen as layers, in cobalt               | 2026-12-29 | accepted                                           |
| [0017](0017-the-contact-form-keeps-a-page-of-its-own-which-leads-back-to-the-cv.md)      | The contact form keeps a page of its own, which leads back to the CV      | 2026-12-30 | accepted                                           |
| [0018](0018-a-projects-map-is-seen-straight-from-the-front.md)                           | A project's map is seen straight from the front                           | 2027-01-01 | accepted                                           |
