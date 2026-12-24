# 0011. A job leads with the kind of work, and ends with its stack

- Status: accepted
- Date: 2026-12-24
- Supersedes: the line of [0003](0003-the-cv-speaks-basque-too.md) about past job titles

## Context

The jobs of the CV carried the titles that the employers gave: four times "Software Engineer" and once "Full-stack Developer". The hero says "Product engineer". The jobs were also uneven: the newest had a summary and three points, and one had a single line. They said more about frameworks than about what was built.

On 2026-12-24 the owner asked for one coherent way to name the positions, "keeping in mind that I present myself as product engineer", and for jobs that say first what was done for the product and the business, then the technology, "in a less priority way but still present". Asked to compare three ways to name a position, the owner answered: "The kind of work is more important than the company". Of a first draft that also explained each company, the owner said: "The info about what the company does in general has no room in a CV".

## Decision

- A job's title is the kind of work, "Full-stack engineer" or "Backend engineer", then the company in a quieter tone. There are only these two kinds, so the five jobs read as one path.
- Every sentence says what the owner did. The first names the product and what the work made possible, and the points say how. No sentence describes a company or a client in general.
- The stack closes the job, as one quiet line of names, as it closes a project.
- "Product engineer" is how the owner presents themself today. It stays in the hero, the page's title and the data for search engines, and on no past job.
- The PDF holds the same words. Its page 1 stays a complete CV, and the projects start page 2, as [0004](0004-the-cv-prints-its-pdf-from-its-texts-while-the-image-is-built.md) says.

## Consequences

- A visitor who reads only the titles and the first sentences learns what the owner built, and in which industries.
- A new job needs a stack. It holds only names, so it is the same in every language and lives in the code, as a project's does.
- Page 1 of the PDF has room for two more lines in Basque, the longest of the three. A longer Experience fails the check of the printed file, and with it the build.
- A title here can differ from the one on an old contract or in a company's records.

## Alternatives considered

- **The company first, and the kind of work small below it.** The employers stand out. But the owner finds the kind of work more important.
- **"Product engineer" on every job.** One title, the same as in the hero. But no employer gave it, and it hides that two of the jobs were backend work.
- **No title at all**, only the company. The calmest page. But a recruiter, and the programs that read CVs, look for a title.
- **A line under each title that names the field**, such as "Digital identity". Easy to scan. But the first sentence of each job already says it.
