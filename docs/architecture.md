# Architecture

This prototype recommends reviewers for a submitted article. A signed-in user submits an article, reads a ranked shortlist of reviewers, and chats with a model to refine it. In surveys, they ask a model about the articles of the corpus. Invitations are out of scope.

It is one Next.js app with its own Neon database ([ADR-0002](./adr/0002-single-nextjs-app-with-its-own-database.md)), split into a frontend and a backend that communicate only over HTTP ([ADR-0004](./adr/0004-frontend-reaches-backend-only-over-http.md)).

```mermaid
flowchart LR
  F[Frontend<br/>in the browser] -->|/api/v1| E[Endpoints]
  E --> A[Assistant]
  E --> R[Recommendations]
  E --> C[Corpus]
  A --> R
  A --> C
  R --> C
  E --> M[Contact]
  A & R & C & M --> K[Kernel]
  M -->|webhook| D[Discord]
  K -->|Drizzle| DB[(Neon Postgres)]
  K -->|LangChain| OR[OpenRouter<br/>embeddings and chat]
```

## Layout

| Path | Holds |
|---|---|
| `src/app/` | Pages and layouts. Frontend code, except `src/app/api/`. |
| `src/app/api/v1/` | Endpoints. Each checks its input, calls one domain function, and returns JSON. |
| `src/app/api/auth/` | Neon Auth's own endpoints, outside the contract. |
| `src/frontend/` | Components and browser code the pages use. |
| `src/contract/` | Zod schemas of each endpoint's request and response. The only code both sides share. |
| `src/backend/kernel/` | Shared infrastructure: environment, database connection, AI clients, sign-in. |
| `src/backend/corpus/` | The articles users browse, and everything linked to them. |
| `src/backend/recommendations/` | Submissions and their shortlists. Excluded reviewers have only a table for now. |
| `src/backend/contact/` | Messages sent from the contact form, and the Discord notification about each one. |
| `src/backend/assistant/` | Surveys, their messages, and the daily limit, with the model interface their use cases receive. The chat has only its table for now. |
| `seed/` | The command that imports a corpus run. The app never uses it. |
| `drizzle/` | Generated migrations. |

## Rules

- Frontend code never imports `src/backend/`, `src/app/api/`, or `seed/`. ESLint enforces this, and the direction of the arrows above.
- A domain keeps its tables in `schema.ts` and exposes one entry point, `index.ts`. Its first function creates that file.
- A domain reads and writes only its own tables, and calls another domain's `index.ts` for anything else. Only a foreign key may import another domain's `schema.ts`. `seed/` is outside the domains and writes the corpus tables directly.
- A domain has a repository, `repository.ts`, which reads and saves its data. It is a component of that domain, not a layer of the app. Use cases hold the rules and receive the repository as a dependency, which `index.ts` injects.
- Read environment variables through `src/backend/kernel/env.ts`, which validates them with Zod. The exceptions are `drizzle.config.ts` and `NEXT_PUBLIC_` variables, which the browser reads.
- Validate anything from outside (requests, corpus runs, model output) with Zod.
- Check the session, with `auth.getSession()` from `src/backend/kernel/auth.ts`, in every endpoint that touches a user's data. No middleware protects them.
- `cacheComponents` is on, so a component that reads the address or the session sits inside `<Suspense>`.
- The assistant reaches the chat model only through its model interface (`model.ts`), so tests replace it with a scripted fake. Answers stream as newline-delimited JSON on the Node.js runtime.
- Drizzle uses Neon's HTTP driver, which has no interactive transactions. Use `db.batch` to write several rows atomically.
- Neon owns the `neon_auth` schema ([ADR-0003](./adr/0003-neon-auth-for-sign-in.md)). Check that a generated migration doesn't change it.

## Not built yet

- Chat
