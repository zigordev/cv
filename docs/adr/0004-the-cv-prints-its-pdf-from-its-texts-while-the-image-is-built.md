# 0004. The CV prints its PDF from its texts while the image is built

- Status: accepted
- Date: 2026-12-22
- Supersedes: none

## Context

The CV's plan offers the CV as a PDF in each language, from a "Download CV" button in the hero and in the Contact part. Question 5 of the plan sets the rules the file keeps, so that people, screen readers and the programs that read CVs all get the same words: one column of real text in reading order, standard section names, the projects on page 2, nothing in a page header or footer, a contact line with the site and GitHub written out and no email or phone, every job in one pattern with its dates in one format, fixed fonts and never Type 3, whole letters, and a tagged file with bookmarks, the title "Zigor López, CV" and its language. A test holds every language to every rule on every build.

Three facts shaped how:

- On 2026-12-22 the same page was printed twice with Chromium on the Mac. With the variable Mona Sans of the web pages, the file held 5 Type 3 fonts, and macOS's PDFKit read "DEHN" as "D EHN". With the fixed files of `@fontsource/mona-sans` 5.3.1, under the OFL-1.1, it held none, and PDFKit and poppler read every word whole. The owner chose the fixed files the same day: "Fixed Mona Sans".
- The image is built on Alpine Linux. Playwright's own Chromium is built for glibc and does not run there. Alpine's own `chromium` package does, and Playwright drives it through `executablePath`: version 158 on Alpine 3.24, against 161 in Playwright.
- A check has to read the file back. The owner chose pdf.js on 2026-12-22, "A, pdf.js": `pdfjs-dist` 6.5.438, under Apache-2.0.

## Decision

- The PDF is printed from the same texts as the pages. Nobody writes it by hand, and git never holds it. `apps/cv-web/src/print/document.ts` writes the print page from the CV in one language, with the design system's tokens in light and the fixed Mona Sans embedded. `apps/cv-web/print/make.ts` prints it with Chromium as A4, tagged and with bookmarks, into `apps/cv-web/pdf/zigor-lopez-cv.<language>.pdf`.
- `print/make.ts` reads each file back with pdf.js and holds it to the rules in `src/print/rules.ts`. A broken rule fails it, and so fails whatever runs it.
- The image's build stage installs Alpine's `chromium` and runs `print/make.ts` with `CHROMIUM_PATH=/usr/bin/chromium`. The runtime image carries the three files and no browser.
- The web app serves each file at `/zigor-lopez-cv.pdf`, `/es/zigor-lopez-cv.pdf` and `/eu/zigor-lopez-cv.pdf`, to show in the browser, kept for an hour. Both buttons link to the page's own language with `download`.
- Every pull request checks the rules three times. The page check prints the files with Playwright's Chromium, serves them and reads them back. The journey downloads the Basque file from the container. The pipeline builds the image, which prints them again with Alpine's Chromium.

## Consequences

- A text changed in Fink changes the PDF at the next build. A change that breaks a rule, such as a section name that is not the standard one or a job's dates in another format, fails the build and never ships.
- The build stage downloads about 300 MB of Chromium and its libraries, about a minute without a cache. The runtime image grows only by the three files, about 130 KB.
- Alpine's Chromium runs a few versions behind Playwright's. Both print with the same Skia writer, and the image's build checks the same rules, so a difference between them fails there.
- The print page keeps to the letters of the two embedded subsets, Latin and Latin Extended. A unit test fails on a text that holds another letter, which a system font would otherwise fill in.
- pdf.js 6 returns a file's tag flags as a Map, while its types still describe an object. `print/read.ts` reads both.

## Alternatives considered

- **A PDF committed to git.** No browser in the build, but the file drifts from the texts each time one changes in Fink, and a diff of it shows nothing.
- **Printing when someone asks.** Always fresh, but the runtime image would carry a 300 MB browser, start it on a request, and give an attacker more to reach.
- **A library that draws the PDF, such as react-pdf or pdfmake.** No browser at all, but a second layout to keep in step with the mockup, without the design system's tokens.
- **The variable font.** The same files as the pages, but Chromium writes it as Type 3 fonts, whose words some readers split.
- **unpdf as the reader,** MIT, a 2.5 MB wrapper of pdf.js. Smaller, but one more package between the check and the reader. The owner chose pdf.js itself.
- **poppler's `pdftotext` as the reader.** It reads well, but it is a system tool, not on npm, so the laptop, the pipeline and the image would each need it installed.
