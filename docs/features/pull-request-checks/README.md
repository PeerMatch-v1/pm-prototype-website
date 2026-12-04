---
feature: pull-request-checks
status: active
created: 2026-12-04
updated: 2026-12-04
spec: "#8"
---

# Pull request checks

GitHub Actions lints, tests, and builds the app on every pull request and every push to `main`, so developers see a problem before merging.

## How it works

```mermaid
flowchart LR
  P[Pull request or push to main] --> I[Install]
  I -->|ok| L[Lint]
  L -->|ok| T[Test]
  T -->|ok| B[Build]
  B -->|ok| G[Check passes]
  I & L & T & B -->|fails| X[Check fails]
```

The first failure stops the run, so later steps don't report theirs.

## Example

A pull request breaks a test:

| Step | Result |
|---|---|
| `npm ci` | passed |
| `npm run lint` | passed |
| `npm test` | failed |
| `npm run build` | skipped |

The pull request shows **Lint, test, and build** as failed. Run the same command locally to reproduce it.

## Rules and limits

- A new push to a pull request cancels its previous run. Runs on `main` always finish.
- The run uses no secrets and never connects to the database. The build only needs the placeholders in `.env.example`, so add any new required variable there too.
- A failed check doesn't block merging until an admin makes it required in the repository settings.
- It doesn't deploy or run migrations.

## More

- [Changelog](./CHANGELOG.md)
- The workflow is in [`ci.yml`](../../../.github/workflows/ci.yml)
