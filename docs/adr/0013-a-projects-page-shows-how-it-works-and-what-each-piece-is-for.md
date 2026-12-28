# 0013. A project's page shows how it works, and what each piece is for

- Status: accepted
- Date: 2026-12-27
- Supersedes: none

## Context

Each live project had a case study: The problem, What I did, How it works and The outcome, in 230 to 310 words of text, and a link to the next project.

On 2026-12-27 the owner wrote that recruiters "don´t care about the problem", and that they care about "having info on how it works and what each piece is for in detail". The owner asked for "graphics or drawings with the flows" wherever they make sense, and for no link to the next project and no words about older versions.

The owner compared three drawings of the platform's page. Each ended with the same table of the pieces. They differed in the picture above it: a drawing for each flow, one map whose flows light up one at a time, or one still picture of the whole. The owner chose the second.

## Decision

- The page keeps its top: the project's kind, name, status and line, the role, the dates, the stack, the code and three numbers.
- **How it works** is one map of the project's pieces, in the places where they run. A button for each flow, such as a visit or a deploy, lights up the pieces that it passes, numbers them and joins them with arrows. Its steps stand under the map as text. The map is `FlowMap` of the design system.
- **What each piece is for** is a table: each piece, what it does here, and why it is this one. The reason comes from a decision record, the handbook, a measurement or its use here, never from a comparison that nobody made.
- The page tells no problem, no outcome and no older version, and leads back to the projects only.
- The steps of every flow are in the page as text, also the ones that do not show. So a page without its script, a screen reader, a search engine, paper and Ask get them all.
- The browser gets the texts that its own modules use, listed in `src/i18n/browser-messages.ts`, and no others.

## Consequences

- A visitor sees what runs where, follows one flow at a time, and finds in the table why each tool is there.
- A change to a project can change its map, its steps and its table, each in three languages. The Basque of all of it is a draft that the owner corrects, as [0003](0003-the-cv-speaks-basque-too.md) says.
- The names on the map are short: on a phone a piece has room for about ten letters in a line.
- Ask reads all of it. Its text of the CV doubled, from 11,174 to 22,529 characters in English. By the prices and the test in [0007](0007-ask-answers-with-claude-sonnet-5-6-and-spends-at-most-5-dollars-a-month.md), a visit's first question then costs about $0.03 in place of $0.017, so $5 pays for about 150 visits that ask, in place of 250 to 300. That is worked out, not measured. The limits of 0007 stay.
- The home page got lighter, from 22.0 to 16.5 KB compressed, because it no longer carries the texts of the other pages. The platform's page went from 17.0 to 19.0 KB.

## Alternatives considered

- **A drawing for each flow, one under the other.** Everything shows at once, without a click. But the same pieces come back in each drawing, and the page is long, above all on a phone.
- **One still picture of the whole.** The simplest. But it cannot say in which order things happen, and on a phone it is too small to read.
- **The case study, with drawings added.** It keeps the story. But the story is what the owner asked to leave out.
