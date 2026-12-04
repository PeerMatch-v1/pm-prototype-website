---
feature: corpus-import
status: active
created: 2026-12-03
updated: 2026-12-03
spec: "#1"
milestone: "Project foundations"
---

# Corpus import

A developer fills the database with one command. It imports a run, the folder that [corpus-bootstrap-script](https://github.com/PeerMatch-v1/corpus-bootstrap-script) writes.

## How it works

```mermaid
flowchart LR
  F[Run folder] --> R[Read and check]
  R -->|invalid| E[Report the problem, write nothing]
  R -->|valid| S[Save to the database]
  S -->|stopped halfway| A[Run it again]
  A --> R
```

The whole run is checked before the first entry is saved.

## Example

```bash
npm run db:seed -- ../corpus-bootstrap-script/out/2026-12-03T20-26-48Z
```

```text
Imported 700 articles and 2477 authors.
```

It writes to the database in `DATABASE_URL`, from `.env.local`. Apply the migrations first, with `npm run db:migrate`.

An invalid run stops before anything is written:

```text
Invalid run: article https://openalex.org/W1000000001 has no embedding
```

## Rules and limits

- Importing adds new entries and updates existing ones. It never deletes, so importing again is safe.
- Every article needs an embedding of 1,536 numbers, and the run must name the model that made them.
- Everything a run refers to must be in that run.
- Runs stay out of git.

## More

- [Technical details](./technical.md)
- [Changelog](./CHANGELOG.md)
- The imported [articles](../articles/README.md) can be browsed
