# 0012. Ask sits in the top bar, which holds no links to the parts

- Status: accepted
- Date: 2026-12-24
- Supersedes: the lines of [0009](0009-the-big-bar-only-asks-claude-and-the-top-bar-leads-through-the-cv.md) about the big bar in the hero, the Ask button, the links to the parts and their mark, and the lines of [0010](0010-the-top-bar-holds-the-pdf-the-message-and-the-profiles.md) about the bar below 900 px

## Context

The top bar held links to three of the five parts of the home page, and marked the one being read. The whole CV takes about four screens on a laptop and five on a phone, so the links saved little scrolling. Ask had two shapes: a big field in the hero, and a button in the bar that appeared once the field had scrolled away.

On 2026-12-24 the owner doubted that the three links "make sense at all given the small size of the content and that we are omiting some sections there", and asked whether Ask could then sit in the bar "in a permanent way". The owner compared two drawings of the real page, both without the links: Ask always in the bar, and Ask in the hero as before. The owner chose the first.

## Decision

- The top bar holds no link to a part of the home page, and marks none.
- Ask is one field in the middle of the top bar, on every page and at every place of it. The hero holds only its text.
- From 900 px the field takes the words itself, up to 512 px wide, with its Ask button. The questions to try and the answer open under it, beside the page. Below 900 px the field opens Ask over the page.
- From 600 px the bar also holds the photo and the name, the PDF, the contact page, the two profiles and the languages. The words of the first two show from 1200 px, as 0010 says.
- Below 600 px the bar holds the photo, the field, the PDF and the contact page as icons, and a menu button. The name starts the hero instead. The menu is a sheet at the bottom of the screen, with the two actions in words, the profiles and the languages. It closes on a link. Below 360 px the two icons leave the bar, because the menu holds both.
- While `cv-ask` is off, the bar shows no field, and the name stays beside the photo on a phone too.

## Consequences

- A visitor asks from the line being read, and the answer opens next to it. More visitors may ask, and the limits and the monthly budget of [0007](0007-ask-answers-with-claude-sonnet-5-6-and-spends-at-most-5-dollars-a-month.md) hold.
- The first screen invites less strongly to ask. In exchange it shows more of the CV: at 1280 by 800 px, Experience starts about 100 px higher.
- To reach a part, a visitor scrolls. The addresses of the parts, such as `/#projects`, still work, because the sources of an answer and the case studies lead to them.
- The script that followed the page's position is gone, so nothing in the bar appears or moves while the page scrolls.
- The field is narrow on a phone, about 146 px at 375 px, so its words are short: "Ask my CV", "Tu pregunta" and "Zure galdera". The page check draws the bar at every width from 320 to 1440 px, and fails when a language's words are cut.

## Alternatives considered

- **Ask big in the hero, and a button in the bar once it has scrolled away**, without the links. The strongest invitation on the first screen. But one thing keeps two shapes, and on a phone the second is an icon alone.
- **The links as they were.** One click to three of the parts. But they take the room that Ask needs, for a page of four screens.
- **Links to all five parts.** No part is left out. But the bar was already full with three, as 0010 says, so Ask would have no room.
- **The menu over the whole screen**, as it was. It suits a list of links. Without them it is almost empty.
