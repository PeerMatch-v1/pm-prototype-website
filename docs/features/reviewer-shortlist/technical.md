# Reviewer shortlist: technical details

The rules are in the Recommendations domain, which asks the Corpus domain for articles and authors.

```mermaid
sequenceDiagram
  participant Screen as New submission
  participant R as Recommendations
  participant OR as OpenRouter
  participant Corpus
  Screen->>R: POST /api/v1/submissions
  R->>OR: embed the submission
  OR-->>R: embedding
  R->>Corpus: rankArticles, describeArticles, findCoAuthorIds
  Corpus-->>R: closest articles, their authors, conflicts
  R->>R: choose by author score
  R->>R: save the submission and its shortlist
  R-->>Screen: 201, with the id
```

A failed embedding saves nothing. The submission and its shortlist are saved together.

| File in `src/backend/recommendations/` | Does |
|---|---|
| `create-submission.ts`, `open-submission.ts`, `run-submission.ts` | The use cases |
| `shortlist.ts` | Chooses the reviewers and finds conflicts |
| `author-score.ts`, `education-level.ts` | Score the authors of an article |
| `match.ts` | Turns a match into a percentage and a label |
| `shared-terms.ts` | Finds the terms to highlight |
| `embed.ts` | Embeds a submission |

The screens are in `src/frontend/submissions/`. The map uses Leaflet with MapTiler, or with OpenStreetMap when `NEXT_PUBLIC_MAPTILER_KEY` is not set. `submissions.test.ts` tests the use cases with fakes for the repository, the corpus, and the embeddings.

## Comparing

- The match is the cosine similarity between the two embeddings. Only articles embedded with the same model are compared.
- The embedded text must have the corpus's format: title, abstract, and keywords joined by commas, with blank lines between them. LangChain replaces line breaks by default, so `stripNewLines` is off in `src/backend/kernel/ai.ts`.
- The corpus has some articles twice. Those with the same title count as one.
- The label comes from the rounded percentage, so the two never disagree.

## Education level

ORCID titles are free text in several languages, such as "PhD", "Doutorado", or "Mestre". `education-level.ts` recognizes them by pattern. Someone still studying for a title doesn't have it yet, and a postdoc counts as a doctorate.

## Shared terms

A term is highlighted when both texts use it, at most 12% of the articles do, and at least a quarter of those have it in their keywords. This keeps "lipase" and drops "benefit".

## Data

```mermaid
erDiagram
  USER ||--o{ SUBMISSION : enters
  SUBMISSION ||--o{ SUBMISSION_AUTHOR : "written by"
  SUBMISSION ||--o{ SHORTLISTED_REVIEWER : has
  AUTHOR |o--o{ SUBMISSION_AUTHOR : "known as"
  AUTHOR ||--o{ SHORTLISTED_REVIEWER : "recommended as"
  ARTICLE ||--o{ SHORTLISTED_REVIEWER : "led to"
```

A submission keeps its embedding, the model that made it, and the options behind its shortlist. A shortlisted reviewer keeps their match, place, and article. The reasons aren't saved.

## Known limits

- Running again reuses the saved embedding unless `OPENROUTER_EMBEDDING_MODEL` has changed. If it has, embed the corpus again first. Until then no article can be compared, and running again leaves an empty shortlist.
- The frontend text repeats the match limits and the author score's points. Change both sides together.
