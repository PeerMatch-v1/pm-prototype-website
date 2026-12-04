# Changelog: Articles

## 2026-12-04: Article map

- Direct change, without a spec: commit `e3ec6c4`. Chosen from three prototypes, on the branch `chore/articles-graph-prototype`.
- A switch shows every article on a map, with similar ones close together.
- `GET /api/v1/articles/similar` returns the pairs of similar articles.
- `GET /api/v1/articles` also returns each article's `field`.

## 2026-12-04: Filters and reading side by side

- Direct change, without a spec: commit `481ae2a`.
- The page shows filters, the list, and the open article side by side.
- Articles can be filtered by year, topic, author, and institution, with counts for each, and sorted by year.
- The navbar has the search and links to the landing page's sections.
- `GET /api/v1/articles` returns every article at once. It no longer takes `query` or `page`.

## 2026-12-03: Project foundations

- Spec: #1 (milestone "Project foundations")
- Tickets: #5
- Feature created: anyone can browse the corpus and search it by article title or author name.
- `GET /api/v1/articles` returns the same data to other clients.
