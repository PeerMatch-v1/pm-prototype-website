# Corpus import: technical details

| Module in `seed/` | Role |
|---|---|
| `read-run.ts` | Reads `corpus.json` and `embeddings.json`, checks them, and returns the rows of each table. Needs no database, and has the tests. |
| `save-run.ts` | Saves those rows |
| `index.ts` | The command |

## Data

```mermaid
erDiagram
  ARTICLE ||--o{ AUTHORSHIP : has
  AUTHOR ||--o{ AUTHORSHIP : has
  AUTHORSHIP ||--o{ AUTHORSHIP_INSTITUTION : lists
  INSTITUTION ||--o{ AUTHORSHIP_INSTITUTION : "listed in"
  AUTHOR ||--o{ EDUCATION : has
  ARTICLE ||--o{ ARTICLE_TOPIC : has
  TOPIC ||--o{ ARTICLE_TOPIC : "assigned in"
  ARTICLE ||--o{ ARTICLE_KEYWORD : has
  KEYWORD ||--o{ ARTICLE_KEYWORD : "attached in"
```

An authorship keeps the author's position, taken from the order of authors in the run.

## Behaviour to know

- Runs repeat some entries. The first one is kept.
- Rows are saved after the ones they refer to, in several requests and not in one transaction. An import that stops halfway leaves part of the run saved, and running it again completes it.
- Nothing is deleted, so a newer run can leave old entries behind. For example, an article can keep an earlier primary topic. The Articles screen shows the one with the highest score.
- Each article keeps the name of the model that made its embedding, as the run records it.
- The embedding size is fixed by `OPENROUTER_EMBEDDING_MODEL`. Changing the model means embedding every article again.
