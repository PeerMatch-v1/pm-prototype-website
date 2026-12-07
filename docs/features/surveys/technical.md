# Surveys: technical details

## Modules

| Module | Holds |
|---|---|
| `src/backend/assistant/surveys.ts` | The use cases: start, ask, list, open, change settings, delete, daily limit. They hold every rule above. |
| `src/backend/assistant/model.ts` | The model interface the use cases receive: system instructions, messages and tools in, a stream of events out. |
| `src/backend/assistant/langchain-model.ts` | The real model: the kernel's `ChatOpenRouter` (`OPENROUTER_CHAT_MODEL`) behind that interface. It runs the tool rounds. |
| `src/backend/assistant/daily-limit.ts` | The daily limit, meant to be shared with the chat. |
| `src/backend/assistant/repository.ts` | Reads and saves surveys, messages and counts. |
| `src/backend/corpus/search-articles.ts` | Ranks articles for an embedding, filters by the settings, drops copies, and describes the result. |
| `src/app/api/v1/surveys/answer.ts` | Turns an answer into a newline-delimited JSON response, or a refusal. |
| `src/frontend/surveys/` | The page: list, conversation, settings panel, cards, and the stream reader. |

The assistant reaches the corpus only through its `index.ts` (`searchArticles`, `summarizeArticles`, `listFields`), and takes the match labels from `describeMatch` in the recommendations domain's `index.ts`.

## Answering a question

```mermaid
sequenceDiagram
  participant Page
  participant Endpoint
  participant Surveys as Survey use cases
  participant Model
  participant Corpus
  Page->>Endpoint: POST /surveys/id/messages
  Endpoint->>Surveys: askSurvey
  Surveys->>Surveys: owner? messages left today?
  Surveys->>Model: instructions, settings in words, 20 earlier messages, question
  Model->>Surveys: call search(query)
  Surveys-->>Page: query
  Surveys->>Corpus: searchArticles(embedding of query, settings)
  Corpus-->>Surveys: ranked articles
  Surveys-->>Model: close articles with their keys, or "nothing close"
  Model-->>Page: text deltas
  Surveys->>Surveys: save both messages and count, in one db.batch
  Surveys-->>Page: citations, then done
```

- The first round requires a tool call (`tool_choice: "required"`), so the model always searches. It can search up to three times; the last round keeps the tools declared with `tool_choice: "none"` so it has to answer. Only the last search's articles can be cited, and its query is the one saved.
- An article's key is the last part of its OpenAlex id (`W2034…`). Citations are the keys in brackets, alone or in lists such as `[W1, W2]`, that the last search found close, in order of first citation.
- Before the model reads the earlier messages, `history` in `surveys.ts` rewrites each bracket of an answer that cites its saved citations into the quoted titles (`[W1, W2]` → `"Title 1", "Title 2"`), from one `summarizeArticles` call, skipped when nothing is cited. Brackets that cite nothing are left alone. Only the model's input changes. Without this, the model referred back to earlier articles by key, which the current search hadn't returned, so they showed as raw keys.
- A key the model writes that the last search didn't return gets no card; `answer.tsx` leaves its brackets as text. It isn't stripped from the stream, since keys arrive split across text deltas.
- Refusals (`not_found`, `daily_limit_reached`) happen before the model is called, so they answer as ordinary JSON errors. Once streaming starts, a failure ends the stream with a `failed` event and nothing is saved. Its code is `provider_quota_exceeded` when the model or the search got HTTP 402 from OpenRouter (found by `isOutOfCredits` in `src/backend/kernel/ai-errors.ts`, which also logs "OpenRouter is out of credits."), `embedding_failed` for another search failure, and `model_failed` otherwise. An OpenRouter rate limit (HTTP 429) is still `model_failed` or `embedding_failed`.
- A new survey is saved only with its first answer, so a failed first question leaves no empty survey.
- The check and the count aren't atomic: two questions sent at the same moment with one message left can both pass. A prototype accepts this.

## Data model

```mermaid
erDiagram
  NEON_AUTH_USER ||--o{ SURVEY : owns
  NEON_AUTH_USER ||--o{ DAILY_MESSAGE_COUNT : "counted per UTC day"
  SURVEY ||--o{ SURVEY_MESSAGE : holds
```

| Table | Columns |
|---|---|
| `survey` | id, user id, title (the first question), article count, fields (empty for any), min cited by, year from, year to, created at |
| `survey_message` | id (also the order), survey id, role, content, model (null for the user), search query, citations |
| `daily_message_count` | user id, day (UTC date), count; primary key on both |

`citations` is a JSON array of `{ "articleId", "match" }`, with the match from 0 to 1, so cards keep their match when the survey is reopened. Deleting a survey or a user cascades. Migration: `drizzle/0004_survey.sql`.

## Tests

`surveys.test.ts` drives the use cases with in-memory fakes for the repository, corpus, embeddings and clock, and a scripted model that replays text and searches. `search-articles.test.ts` covers each filter with a faked corpus repository. The endpoints, the page and the LangChain model aren't unit-tested.

## Decisions

- One domain for surveys and the chat: [architecture](../../architecture.md), the `assistant` row.
- Neon's HTTP driver has no transactions, so the save uses `db.batch`.
- The frontend reads the stream over HTTP only ([ADR-0004](../../adr/0004-frontend-reaches-backend-only-over-http.md)).
