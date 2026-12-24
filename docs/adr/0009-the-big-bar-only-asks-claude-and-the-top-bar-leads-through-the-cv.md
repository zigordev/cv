# 0009. The big bar only asks Claude, and the top bar leads through the CV

- Status: accepted
- Date: 2026-12-23
- Supersedes: the line of [0003](0003-the-cv-speaks-basque-too.md) about the small words that the search drops

## Context

The CV went live on 2026-12-23. Its big bar in the hero did two jobs: it found words in the CV and jumped to them, and it asked Claude. On a computer the links to its parts sat in the top bar, which scrolled away with the page, so past the first screen nothing led anywhere and nothing said which part was in view. Below 900 px a second bar floated at the bottom, with Experience, Projects, Contact and Search. It covered about a tenth of a phone's screen, and on an iPhone it stacked on Safari's own bar.

That day the owner asked that the bar be "just for the AI questions, not to navigate". The owner then compared four layouts of the home page, and kept today's page with the sections of the one called "editorial", which sets each part's name beside its content. Last, the owner compared the navigation as it was with a bar that stays, both scrolled into Experience, and answered "Pinned bar". The bar stays in every product, as toolkit's [record 0099](https://github.com/zigordev/toolkit/blob/main/docs/adr/0099-the-top-bar-stays-at-the-top-of-the-screen.md) says.

## Decision

- The big bar only asks Claude. With nothing typed it offers three questions to try, and typed words leave one row, which asks. The search for words is gone, with its texts and its event `search.result_chosen`.
- One top bar leads through the CV, on every page and at every width. It stays at the top of the screen, and nothing covers the bottom. From 900 px it shows the links to Experience, Projects, Skills and Contact. Below 900 px a menu holds them, with the languages at its foot.
- The link of the part being read is marked. Education and Languages have no link, so nothing is marked there.
- An Ask button shows in the top bar once the big bar has scrolled away, and from the start on every other page.
- Each part of the home page sets its name beside its content from 840 px, under a thin line. Jobs and studies are rows, with the dates at the end. Projects, Skills and Languages keep their cards, pills and tiles.

## Consequences

- To find a word, a visitor uses the browser's own search, which finds every word of the page.
- Ask is one tap away on every page, so more visitors may use it. The limits and the monthly budget of record 0007 hold.
- On a phone a part is two taps away, the menu and its link, where the floating bar took one. In exchange the page keeps the whole height below the top bar.
- While `cv-ask` is off, the pages show neither the big bar nor the button, because a bar that only asks has nothing else to do.
- The mark and the Ask button follow the page's position, which a script in `top-bar.client.tsx` reads as the page scrolls. A new part of the home page joins the list `sections` there, or the mark skips it.

## Alternatives considered

- **One bar that finds words and asks**, as before. One place for both. But the bar then mixes two jobs, and the owner wants it for questions alone.
- **The floating bar on a phone**, as before. One tap to a part. But a site then keeps two navigations in step, and the bar takes its tenth of the screen on every page.
- **A bar that stays on a computer only.** The smallest change. But the phone keeps the floating bar and its faults.
- **The other two layouts**, one that refines today's page and one that sets everything in tiles. The owner chose today's page with the editorial sections.
- **Projects, skills and languages as rows too**, as the editorial layout drew them. It needs a part that the design system lacks, a row with an icon, so it waits for the owner's word.
