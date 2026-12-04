# AGENTS.md

PeerMatch website prototype: a Next.js 16 (App Router) + TypeScript app. Development follows the standard AI-assisted workflow adopted from [PeerMatch-v1/dev-agentic-workflow](https://github.com/PeerMatch-v1/dev-agentic-workflow), described in [docs/dev/workflow.md](./docs/dev/workflow.md).

`AGENTS.md` is the source of truth for agent instructions. `CLAUDE.md` only imports it.

## Stack and commands

- Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, ESLint (`eslint.config.mjs`). Package manager: npm.
- Drizzle on Neon Postgres, Neon Auth, Zod, and LangChain with OpenRouter. Read [docs/architecture.md](./docs/architecture.md) before adding code.
- `npm run dev`: start the dev server on http://localhost:3000.
- `npm run build`: type-check and build for production.
- `npm run start`: serve the production build.
- `npm run lint`: run ESLint.
- `npm run db:generate` / `npm run db:migrate`: create a migration from the schema / apply migrations.
- `npm run db:studio`: browse the database.
- `npm run db:seed -- <run folder>`: import a corpus run from `corpus-bootstrap-script`.
- `npm test`: run the tests with Vitest.

`npm run build` needs a `.env.local`, copied from `.env.example`.

Before opening a PR, `npm run build`, `npm run lint`, and `npm test` must pass. CI runs the same checks on every pull request and every push to `main` (`.github/workflows/ci.yml`).

## Structure

- `src/app/`: pages, layouts, and global styles (App Router), and the endpoints in `src/app/api/`. Import from `src/` with the `@/` alias.
- `src/frontend/`, `src/contract/`, `src/backend/`: browser code, the API contract, and the backend by domain. See `docs/architecture.md`.
- `seed/`: the command that imports a corpus run.
- `.agents/skills/`: one folder per skill, each with a `SKILL.md` (frontmatter with `name` and `description`) and an `agents/openai.yaml` for Codex. This is the directory read by harnesses that follow the `.agents` convention (e.g. Codex).
- `.claude/skills`: symlink to `../.agents/skills` so Claude Code sees the same skills. Do not create files inside it directly.
- `.agents/rules/`: rules every agent must follow. Read all of them before writing code, commits, or PRs.
- `docs/dev/workflow.md`: the development workflow, step by step.
- `docs/agents/`: configuration the skills read (issue tracker, domain docs).
- `docs/adr/`: architecture and workflow decisions, numbered (`0001-title.md`).
- `docs/features/`: feature docs written by `document-feature` (created on first use).

## Conventions

- Code, docs, commits, and issues are written in English.
- Skills are shared with `dev-agentic-workflow`. Third-party skills keep their original content; their origin and every local change are recorded in `.agents/skills/SOURCES.md`. Prefer changing a skill upstream in `dev-agentic-workflow` and copying it here.
- When adding, renaming, or removing a skill, update the list in `README.md` and, if it changes the flow, `docs/dev/workflow.md`.
- Hard-to-reverse decisions become an ADR in `docs/adr/`.

## Agent skills

### Issue tracker

GitHub Issues on `PeerMatch-v1/pm-prototype-website` via `gh`, one milestone per spec. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root and ADRs in `docs/adr/`. See `docs/agents/domain.md`.

### Rules

Follow every file in `.agents/rules/`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
