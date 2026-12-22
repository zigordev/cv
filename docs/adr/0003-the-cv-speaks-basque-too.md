# 0003. The CV speaks Basque too

- Status: accepted
- Date: 2026-12-22

## Context

The CV's plan gave it two languages, English and Spanish, each at its own address, as toolkit's [record 0089](https://github.com/zigordev/toolkit/blob/main/docs/adr/0089-every-web-app-puts-its-language-in-the-address.md) decides for every web app. On 2026-12-21 the owner asked for Basque as well. The owner lives in Bilbao, speaks Basque natively, and Basque is an official language of the Basque Country.

Someone has to write the Basque texts. The owner chose on 2026-12-21, in the cv-build session: "A: you draft, I correct".

## Decision

- Every page of the web app exists in Basque, at `/eu`, beside English at `/` and Spanish at `/es`. The language selector names it "Euskara", and every page's links name it with `hreflang="eu"`.
- The Basque texts live in `apps/cv-web/messages/eu.json`, under the same names as the English and Spanish ones. The session wrote the first draft on 2026-12-22.
- The owner corrects the draft in Fink, toolkit's editor for translators, before the CV goes live at its address. Until then the Basque pages are a draft.
- The company names stay as they are. Past job titles are translated, as the Spanish texts translate them, and keep their meaning: the owner chose on 2026-12-18 to keep them as the employers named them. "Product engineer" stays in English in every language, as in the Spanish texts.

## Consequences

- A text changes in three files, not two, and the `texts` rule of `zigordev check` fails while one of them lacks it.
- A correction in Fink breaks no test, because every test reads its texts by name from the messages.
- The page check opens every page three times, and draws the top bar at every width in Basque too, where words run longer.
- The search drops the small words of each language, Basque among them, such as "eta" and "edo".

## Alternatives considered

- **The owner writes the Basque.** The best Basque from the start, but the build waits until the owner finds the time.
- **Machine translation when the app is built.** No person would read the texts before visitors do, and the build would depend on an outside service.
