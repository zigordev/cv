# 0017. The contact form keeps a page of its own, which leads back to the CV

- Status: accepted
- Date: 2026-12-30

## Context

The contact page and the privacy page showed no way back to the CV. Only the initials in the top bar led home, and nothing on the page said so. The contact page offered "Back to the CV" once a message was sent, and not before.

On 2026-12-30 the owner asked for an "intuitive navigation back to the main page", and weighed two ways: breadcrumbs, as on a project's page, or the form in a modal window over the page. Both were tried in a copy of the CV, on a computer and on a phone.

## Decision

- The contact form keeps a page of its own, `/contact`. No modal window holds it.
- The contact page and the privacy page start with breadcrumbs: "CV", which leads to the home page, then the name of the page. On a phone only "CV" shows, beside an arrow that points back.
- They stand at the same place as on a project's page, and stay there when the message is sent.
- The page for an address that does not exist and the page for a failure keep their one button.

## Consequences

- Every page below the home page says where it belongs, in the same way.
- The title stands 20 px lower on a computer, and 48 px lower on a phone. The form starts 28 px higher on a computer.
- The breadcrumbs lead to the top of the home page, not to the place that the visitor left. The browser's Back does that.

## Alternatives considered

- **A modal window.** The visitor stays on the page they were reading, and the design system has the part, the sheet. But shared links, search engines and the privacy page lead to the contact page, so that page stays and needs its way back in any case. The trial showed more. Escape, a press beside the window and turning a phone lost what was typed. The browser's Back left the page in place of closing the window. On an iPhone the keyboard hid most of the button that sends. And every page would load 49 KB more of scripts, compressed. More code can cure most of this, but not the lack of room beside a keyboard.
- **A modal window on a computer, and the page on a phone.** Each looks right where it is. But the same form would exist in two shapes, each with its own tests.
- **The initials alone**, as before. It costs nothing. But the owner missed a way back, so a visitor will too.
