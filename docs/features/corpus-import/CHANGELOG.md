# Changelog: Corpus import

## 2026-12-03: Embedding model

- Pull request: #7 (review)
- Each article keeps the name of the model that made its embedding. Run `npm run db:migrate` before the next import.
- The import moved to the `seed/` folder. The command is the same.

## 2026-12-03: Project foundations

- Spec: #1 (milestone "Project foundations")
- Tickets: #4
- Feature created: `npm run db:seed -- <run folder>` imports a corpus run.
