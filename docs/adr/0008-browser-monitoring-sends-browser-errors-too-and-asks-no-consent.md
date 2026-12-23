# 0008. Browser monitoring sends browser errors too, and asks no consent

- Status: accepted
- Date: 2026-12-23
- Supersedes: none

## Context

Every page of the CV runs the template's browser monitoring, `@zigordev/rum`, which is built on Grafana's Faro. It sends the page opened, how fast it loads, the type of device and browser, the buttons used, and the errors the browser meets. They go to the CV's own `/rum`, which the platform routes to Grafana Cloud in Ireland, where they are kept for 14 days. It keeps a random visit number in the open tab only, and sets no cookie. The privacy page says all of this, and names legitimate interest as the legal basis.

The EU's board of data protection authorities, the EDPB, says that a script that makes the browser send information falls under the cookie rule of the ePrivacy directive, its article 5(3), with or without a cookie: paragraph 33 of its Guidelines 2/2023, version 2.0 of 2024-10-07. Spain's authority, the AEPD, lets a site measure its own audience and speed without asking, under article 22.2 of Spain's LSSI, when the statistics are anonymous, the site's own, not shared or reused, and explained in the privacy policy: its [guide on audience measurement](https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf) of January 2024. Its list of what that covers names the pages seen, load times, device and browser, and clicks. It does not name browser errors. Both were read on 2026-12-22.

On 2026-12-22 the owner was offered four ways: keep it and explain it, drop browser errors, ask first with a bar, or remove browser monitoring.

## Decision

The owner chose to keep it, on 2026-12-23. The CV sends what the template's monitoring sends, browser errors included, and asks no consent. The privacy page says what is sent, why, who stores it and for how long. A change of what is sent changes the privacy page in the same pull request.

## Consequences

- Nothing is built, and the CV keeps the reports of errors in its visitors' browsers.
- Browser errors sit outside the AEPD's list, so its exemption does not clearly cover them. If the AEPD, a visitor or a later reading says that they need consent, the fix is the first alternative below, made once in `@zigordev/rum` for every product.
- The privacy page and `@zigordev/rum` stay in step: a new kind of measurement changes both.

## Alternatives considered

- **Drop browser errors, and keep the rest.** Inside the AEPD's list, with no bar. It needed a change in toolkit first, and the CV would have lost the reports of errors in its visitors' browsers.
- **Ask first, with a bar.** Lawful on any reading. But the bar would show on every first visit, against the CV's quiet look, and most visitors never answer, so the measurements would be few.
- **Remove browser monitoring.** Nothing to explain, but no speed measured in real browsers, and the CV would differ from the template.
