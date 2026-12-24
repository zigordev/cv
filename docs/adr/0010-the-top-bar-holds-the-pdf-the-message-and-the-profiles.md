# 0010. The top bar holds the PDF, the message and the profiles

- Status: accepted
- Date: 2026-12-24
- Supersedes: the lines of [0009](0009-the-big-bar-only-asks-claude-and-the-top-bar-leads-through-the-cv.md) about the link to Contact

## Context

The home page ended with Contact: a line about getting in touch, "Send a message", "Download CV", and a button each for GitHub and LinkedIn. The hero held the first two buttons as well. So the two things a visitor is meant to do sat at the top and at the end of the page, and a reader in between saw neither. The contact page already holds the same line and both profiles.

On 2026-12-24 the owner asked to remove the section, to move the two buttons "to a general fixed place (maybe the pinned nav bar)", and to show GitHub and LinkedIn "in a more minimalistic way, like just with the icons". The owner compared three drawings of the real page, and chose the one that keeps the words of the two buttons on a computer.

## Decision

- The home page has no Contact section, and its hero holds only its text and the big bar. The top bar holds the PDF, the message and the two profiles, on every page.
- From 1200 px, "Download CV" and "Send a message" show with their words. From 900 to 1199 px they show as icons, and the language selector as its icon. The logos of GitHub and LinkedIn show from 900 px.
- Below 900 px the two icons sit beside the menu. The menu's foot holds both as buttons with their words, then the two logos and the languages.
- Each icon carries its name for a screen reader. On a touch screen from 375 px wide it is 48 px, as the design system's own controls are.
- The logos are `CompanyLogo` of the design system: each company's own shape, black in light mode and white in dark mode, because GitHub and LinkedIn allow a link to a profile only with their real logo.

## Consequences

- The PDF, the message and the profiles are in reach from any part of any page. On a phone the profiles are one tap further, in the menu.
- The bar is full. In Spanish, the longest of the three languages here, the words need about 1130 px, so they start at 1200 px. A new link or button in the bar has to pass the page check, which draws it at every width from 320 to 1440 px, in each language, with touch and without.
- The links to the parts of the page sit left of the middle, because the end of the bar is wider than its start.
- The mark stays on Skills to the end of the page while Skills still fills the top of the screen.
- An icon on its own shows no hint when the pointer rests on it. The design system has no part for that yet, and the browser's own hint, `title`, makes a screen reader say each name twice.

## Alternatives considered

- **Icons only, at every width.** The calmest bar. But a visitor has to guess what the arrow and the envelope do, and these are the two things the page wants from them.
- **The two buttons under the big bar, and in the top bar once it has scrolled away**, as the Ask button does. The easiest to find, also on a phone. But the first screen stays as busy as it was, and the buttons have no fixed place.
- **The section as it was, beside the new bar.** Nothing to unlearn. But the same buttons then show twice on one screen at the end of the page.
