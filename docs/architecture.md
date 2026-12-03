# Architecture

This prototype recommends reviewers for a submitted article. A signed-in user submits an article, reads a ranked shortlist of reviewers, and chats with a model to refine it. Invitations are out of scope.

It is one Next.js app with its own Neon database ([ADR-0002](./adr/0002-single-nextjs-app-with-its-own-database.md)).

```mermaid
flowchart LR
  U[User] --> N[Next.js app]
  N -->|Better Auth| G[Google sign-in]
  N -->|Drizzle| DB[(Neon Postgres)]
  N -->|LangChain| OR[OpenRouter<br/>embeddings and chat]
  J[Corpus JSON] -.->|seed, planned| DB
```

## Layout

| Path | Holds |
|---|---|
| `src/app/` | Routes and layouts only. They call feature code. |
| `src/features/<feature>/` | One folder per feature: its queries, Server Actions, Zod schemas, and components. Created by the first ticket that needs it. Expected: `submissions`, `recommendations`, `chat`. |
| `src/db/` | Drizzle client, and one schema file per area in `schema/`, exported from `schema/index.ts`. |
| `src/lib/` | Clients shared by features: `env.ts`, `auth.ts`, `ai.ts`. |
| `drizzle/` | Generated migrations. |

## Rules

- Read environment variables through `@/lib/env`, which validates them with Zod. `drizzle.config.ts` is the exception.
- Validate anything from outside (forms, the corpus JSON, model output) with Zod.
- Check the session in every query and Server Action that touches a user's data, next to the query.
- `cacheComponents` is on, so a component that reads the session sits inside `<Suspense>`.
- Drizzle uses Neon's HTTP driver, which has no interactive transactions. Use `db.batch` to write several rows atomically.
- `src/db/schema/auth.ts` is generated. After changing Better Auth plugins, run `npm run auth:generate`, then `npm run db:generate`.

## Not built yet

- Sign-in page
- Corpus tables, pgvector, and the JSON seed
- Article submission and the reviewer shortlist
- Chat
