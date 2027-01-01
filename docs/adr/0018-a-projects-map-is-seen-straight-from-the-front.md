# 0018. A project's map is seen straight from the front

- Status: accepted
- Date: 2027-01-01

## Context

A project's page shows how the project works on one map, as [0013](0013-a-projects-page-shows-how-it-works-and-what-each-piece-is-for.md) says: its pieces in the places where they run, and one flow at a time, filled, numbered and joined with arrows. Since 2026-12-30 the map is a layer of the home page's drawing, opened, as [0016](0016-the-projects-stand-on-the-first-screen-as-layers-in-cobalt.md) says, and it was seen from the same corner as that drawing.

On 2027-01-01 the owner found the diagonal uncomfortable to read, and asked for another drawing. Every name on the map climbed at an angle, the path of a flow went up and down, and the title and the text of the flow stood at the end of it, at the lower right.

Three ways were drawn with the real texts of all 19 flows, in both languages. The owner tried them and chose one.

## Decision

- The map is seen straight from the front. Its names stand level, and its arrows run across or up and down.
- The project's name and its line stand above the map at the left. The buttons, and the title and the text of the chosen flow, stand above it at the right. The steps stand under the map, side by side.
- The buttons and the map keep their place when another flow is chosen.
- The home page keeps its drawing. A pressed layer still moves to the middle, and turns to the front there.
- On a phone the steps stay the drawing. The printed page keeps its order.

## Consequences

- A name on the map is read like any other text.
- This part of the page is about as high as before: 860 to 1,100 px in a window 1280 px wide, where it was 900 to 1,015 px.
- The steps still stand under the map, so the eye still goes from one to the other.
- The view belongs to the design system, so each product that opens a layer gets the same one.
- The page check holds each name to its tile and to its place, and the title clear of the buttons. Seen from a corner, only a person could judge that.

## Alternatives considered

- **In a row.** Only the pieces of the chosen flow, side by side, each with its text right under it. The eye does not jump, and this part of the page gets about a third shorter. But the page no longer shows the whole system, and six steps leave narrow columns for their texts.
- **A tower.** The steps one under another, beside the title, each with its text next to it, as on a phone. The title, the flow and its steps stand in one view. But it reads more like a list than like a flow, and it does not say where each piece runs.
- **The diagonal, as it was.** It looks like the home page's drawing. But nothing on it stands level.
