# 0015. The CV speaks English and Spanish only

- Status: accepted
- Date: 2026-12-29
- Supersedes: [0003](0003-the-cv-speaks-basque-too.md)

## Context

Record 0003 gave every page of the CV a Basque version at `/eu`, beside English and Spanish. A session wrote the Basque texts on 2026-12-22 as a draft for the owner to correct. The CV went live on 2026-12-23, and on 2026-12-29 the texts were still that draft, carried along with each change of the other two.

On 2026-12-29 the owner asked for the Basque translations to be totally removed.

## Decision

- The pages, the PDF, the share pictures, the sitemap and Ask's copy of the CV exist in English, at `/`, and in Spanish, at `/es`. `messages/eu.json` is gone, and the language selector names two languages.
- The API takes `en` or `es` as the page's language, in both of its routes. Its only caller is the CV's own web app, which moves in the same deploy, so `v1` stays.
- An address that starts with `/eu` leads for good, with a 308, to the same page in English. Two rules in `apps/cv-web/next.config.ts` do it, one for `/eu` alone and one for what follows it.
- Basque stays where it is a fact and not a translation: as a language that the owner speaks, and in the name of the University of the Basque Country.

## Consequences

- A text changes in two files, not three.
- A Basque PDF that someone saved names `cv.zigordev.com/eu`, and a link that someone shared may too. Both go on working, in English.
- Spanish is now the longest text of the CV. Page 1 of its PDF has room for two more lines.
- A visit's first question to Ask costs $0.033 at most, in Spanish, in place of $0.040 in Basque.
- Ask's instructions stay as they are: it answers in the language of the question.
- A visitor who has a Basque page open while the change goes live gets an error from the contact form or Ask, until they load a page again.

## Alternatives considered

- **The Basque pages, left out of the language selector.** An old link would go on working in Basque. But every text would still change in three files, and the draft would stay public.
- **No page at `/eu`.** The code would hold no trace of it. But the link in a saved Basque PDF would open a page that says that it does not exist.
