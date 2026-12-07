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

A failed embedding throws `EmbeddingFailed`. Its `outOfCredits` is true when OpenRouter answered HTTP 402, which `isOutOfCredits` in `src/backend/kernel/ai-errors.ts` finds through the error's causes. The endpoints then refuse with `provider_quota_exceeded` (503) and log "OpenRouter is out of credits." for the operator; otherwise with `embedding_failed` (502). LangChain doesn't retry a 402. See [api.md](./api.md#errors).

| File in `src/backend/recommendations/` | Does |
|---|---|
| `create-submission.ts`, `open-submission.ts`, `run-submission.ts` | The use cases |
| `shortlist.ts` | Chooses the reviewers and finds conflicts |
| `author-score.ts`, `education-level.ts` | Score the authors of an article |
| `match.ts` | Turns a match into a percentage and a label |
| `shared-terms.ts` | Finds the terms to highlight |
| `embed.ts` | Embeds a submission |

The screens are in `src/frontend/submissions/`. The map is in `reviewer-map.tsx` (see [Map](#map)). `submissions.test.ts` tests the use cases with fakes for the repository, the corpus, and the embeddings.

## Comparing

- The match is the cosine similarity between the two embeddings. Only articles embedded with the same model are compared.
- The embedded text must have the corpus's format: title, abstract, and keywords joined by commas, with blank lines between them. LangChain replaces line breaks by default, so `stripNewLines` is off in `src/backend/kernel/ai.ts`.
- The corpus has some articles twice. Those with the same title count as one.
- The label comes from the rounded percentage, so the two never disagree.

## Education level

ORCID titles are free text in several languages, such as "PhD", "Doutorado", or "Mestre". `education-level.ts` recognizes them by pattern. Someone still studying for a title doesn't have it yet, and a postdoc counts as a doctorate.

## Shared terms

A term is highlighted when both texts use it, at most 12% of the articles do, and at least a quarter of those have it in their keywords. This keeps "lipase" and drops "benefit".

## Map

Leaflet places the pins and handles zoom. The tiles under them depend on `NEXT_PUBLIC_MAPTILER_KEY`:

```mermaid
flowchart LR
  K{"NEXT_PUBLIC_MAPTILER_KEY set?"} -->|yes| M["MapTiler streets-v4 tiles<br/>MapTiler logo, bottom left<br/>© MapTiler © OpenStreetMap contributors"]
  K -->|no| O["OpenStreetMap tiles<br/>© OpenStreetMap contributors"]
```

| | With a key | Without a key |
|---|---|---|
| Tiles | `https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}{r}.png?key=…` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` |
| Retina | `@2x` tiles on high-density screens | Not available |
| Logo | Required on MapTiler's free plan | None |

- The key is read in the browser, so it is a `NEXT_PUBLIC_` variable and not part of `env.ts` ([architecture](../../architecture.md#rules)). Next.js writes it into the browser code at build time: after changing it, restart `npm run dev` or redeploy.
- Visitors can see the key. Restrict it to the site's domains in MapTiler, and use a separate key for `localhost`. A request from a domain that isn't allowed gets `403` and an "Invalid key" tile.
- The value must be the key alone. Any text after it on the same line becomes part of the key, and MapTiler rejects it.
- MapTiler's free plan allows 100,000 requests a month, and the tiles stop until the next month after that. It is meant for prototypes and non-commercial use.
- Leaflet blends tiles with `mix-blend-mode: plus-lighter`, which draws light lines between them at half zoom levels. `submissions.css` turns the blending off.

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
- An OpenRouter rate limit (HTTP 429) is still reported as `embedding_failed`, with the generic message.
- The frontend text repeats the match limits and the author score's points. Change both sides together.
