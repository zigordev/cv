# 0016. The projects stand on the first screen as layers, in cobalt

- Status: accepted
- Date: 2026-12-29
- Supersedes: the line of [0009](0009-the-big-bar-only-asks-claude-and-the-top-bar-leads-through-the-cv.md) about each part's name beside its content, the lines of [0010](0010-the-top-bar-holds-the-pdf-the-message-and-the-profiles.md) and [0012](0012-ask-sits-in-the-top-bar-which-holds-no-links-to-the-parts.md) about the words of the two actions, the field below 900 px and the name in the bar, and the line of [0013](0013-a-projects-page-shows-how-it-works-and-what-each-piece-is-for.md) about `FlowMap`

## Context

The home page was a column of text in ink, with the projects as a list of rows under the jobs. Its first screen said who the owner is, and nothing about what the owner builds. The list also hid what the projects have in common: they are one system, in which every product runs on the platform and starts from the toolkit.

On 2026-12-29 the owner asked for other designs that reach the state of the art and keep "the simplicity/minimalistic approach", and said that parts missing from the design system could be added to it. The owner compared four designs, drawn with the real texts, dropped two of them, and chose the one named The system, with its colour. After trying it on the laptop the owner asked for two changes. The list of jobs on its first screen was "redundant", because Experience says the same right below. And the drawing had to hold more products than today.

## Decision

- The first screen of the home page holds the name, the role and the owner's line, and the projects as one drawing. The platform and the shared services are plates, one on top of the other, and the products are tiles on the top plate. It holds no list of jobs.
- A layer is the link to its project. The pointer or the keyboard chooses it, and a press opens its page. On a touch screen the first tap chooses it, and the second opens it. The words of the chosen project stand beside the drawing, or under it below 960 px. A project in development has a dashed line, and opens nothing.
- A project's page is that layer, opened: its pieces stand on it as tiles, in the places where they run. It shows one flow at a time, with its steps as text, as 0013 says. On a phone the steps are the drawing.
- There is one colour, cobalt. What is chosen is filled with it, what belongs to that has its lightest shade, and all the rest is ink on a plain page, with thin lines.
- The drawing keeps its size as the products grow, and its tiles get smaller: up to 4 products at the size of today, up to 9 with a smaller name, which a phone leaves out, and up to 16 with the logo alone. With a seventeenth the tests fail, so that a person thinks the drawing over.
- The top bar shows the initials without the name, which is the title of the home page. "Download CV" and "Contact" show their words from 960 px. Below 900 px Ask is a button with its word.
- While an answer of Ask is open, the drawing lights the layers that the answer used, and the jobs, skills and studies it used are marked.

## Consequences

- The first screen says who the owner is, what the owner builds and how it holds together.
- The home page is shorter: about three screens on a laptop, where it took four, and four on a phone, where it took five.
- The drawings are lines that the browser draws, with no picture and no library. Compressed, a page loads 2 to 5 KB more of scripts and 3 to 6 KB more of styles than before.
- The order of the projects is the order of the layers, from the ground up. A new service joins at its height, and a new product takes the next tile.
- The names stay short. The page check fails when a name leaves its layer, in either language, on a computer and on a phone.
- The picture of a shared link shows the drawing, with the layer of its page lit. It weighs about 100 to 120 KB, where it weighed 25 to 40.
- The PDF stays as it was, one column of text, because programs read it.

## Alternatives considered

- **Big words**, the owner's line across the first screen, and **The question**, where Ask fills it. The owner dropped both.
- **One screen**, the whole CV at once, with the details of a job on request. It asks for the least scrolling. But everything shows at the same strength, and the owner preferred The system.
- **The list of jobs on the first screen.** Recruiters look for the jobs first. But the same jobs stand right below it.
- **A top plate that grows to one side** with the products. The names stay big. But the drawing leans to that side, and gets too wide for a phone.
- **A second floor of products.** The tiles keep their size. But it hides the ones under it.
