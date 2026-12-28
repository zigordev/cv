# 0014. A project's page goes straight to how it works

- Status: accepted
- Date: 2026-12-28
- Supersedes: the line of [0013](0013-a-projects-page-shows-how-it-works-and-what-each-piece-is-for.md) that keeps the role, the dates and three numbers at the top of the page

## Context

Record 0013 kept the top of a project's page as it was: the kind, the name, the status and the line, then the role, the dates, the stack and the code, and three boxes with a number each, such as "≈ $37 a month".

On 2026-12-28 the owner asked that the role, the dates and the boxes "disappear" from the page of every project. The role was the same on all five pages, "Sole engineer". The date was "Since November 2026" on four of them, and "Since December 2026" on the CV's.

## Decision

- The top of a project's page holds its kind, its name, its status and its line, then its stack and the link to its code. It gives no role and no dates, and holds no boxes with numbers. "How it works" comes next.
- A number stays where it explains a step, a flow or a choice, such as the 51 seconds of a rollback.
- Ask knows what the pages show, so its copy of the CV loses the same parts.

## Consequences

- The map starts on the first screen of a laptop and of a common phone. In English it starts 531 to 576 px from the top at a width of 390 px, in place of 865 to 921 px, and 498 to 521 px from the top at 1280 px, in place of 611 to 673 px.
- Some numbers stay, in the flows and the tables: 7 min 25 s to come back on a new server, 51 seconds to roll back, 141 versions in a month, and 74 and 45 components.
- Others are gone from the CV: what the platform costs a month, how many drills passed, the count of answers during the rollback drill, the time from a merge to production, how many browser tests the design system has, the share of the code that tests cover, and the time from the template to the CV. Ask cannot tell them any more, and answers that the CV does not say.
- Fewer numbers need a new measurement as the projects change.

## Alternatives considered

- **The numbers without the role and the dates.** The page keeps its proof at the top. But the owner asked for less before the map, and the numbers that explain something stand beside what they explain.
- **The numbers for Ask only.** Ask could still say what the platform costs. But each answer links to the part of the CV that it comes from, and that part would not show it.
