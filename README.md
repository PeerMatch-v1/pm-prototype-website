# pm-prototype-website

PeerMatch website prototype, built with Next.js 16, TypeScript, and Tailwind CSS.

- Agent instructions: [AGENTS.md](./AGENTS.md)
- Architecture: [docs/architecture.md](./docs/architecture.md)
- Development workflow: [docs/dev/workflow.md](./docs/dev/workflow.md)

## Getting started

```sh
npm install
cp .env.example .env.local   # then fill in the values
npm run db:migrate           # create the tables in Neon
npm run db:seed -- <run folder>  # import a corpus run
npm run dev      # dev server on http://localhost:3000
npm run build    # type-check and build for production
npm run start    # serve the production build
npm run lint     # ESLint
```

## Workflow

```mermaid
flowchart LR
  A[Align] --> S[Spec] --> T[Tickets] --> I[Implement] --> D[Document] --> P[PR]

  classDef align fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
  classDef spec fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
  classDef tickets fill:#fce7f3,stroke:#db2777,color:#831843
  classDef implement fill:#fef3c7,stroke:#d97706,color:#78350f
  classDef document fill:#dcfce7,stroke:#16a34a,color:#14532d
  classDef ship fill:#ccfbf1,stroke:#0d9488,color:#134e4a

  class A align
  class S spec
  class T tickets
  class I implement
  class D document
  class P ship
```

1. **Align**: interview the operator until the scope is clear (`grill-with-docs`).
2. **Spec**: publish the spec as a GitHub issue in its own milestone (`to-spec`).
3. **Tickets**: break it into vertical-slice sub-issues (`to-tickets`).
4. **Implement**: build test-first and review the diff (`implement` or `implement-spec`).
5. **Document**: update `docs/features/` after the operator confirms (`document-feature`).
6. **PR**: open the PR that closes the spec and tickets (`pr`).

Full details, including the context reset between tickets and implementation: [docs/dev/workflow.md](./docs/dev/workflow.md).

## Structure

```
src/
  app/               # pages, global styles, and the API (App Router)
  frontend/          # components and browser code
  contract/          # request and response schemas both sides share
  backend/           # kernel and domains: corpus, recommendations, assistant
drizzle/             # generated migrations
AGENTS.md            # agent instructions (source of truth)
CLAUDE.md            # imports AGENTS.md for Claude Code
.agents/
  skills/            # skills (one folder per skill, with SKILL.md)
  rules/             # rules every agent follows
.claude/
  skills -> ../.agents/skills
docs/
  architecture.md    # how the app is structured
  dev/
    workflow.md      # the development workflow
  agents/            # config read by skills (issue tracker, domain docs)
  adr/               # architecture and workflow decisions
```

## Skills

Sources and local changes: [.agents/skills/SOURCES.md](./.agents/skills/SOURCES.md).

### User-invoked

- [grill-with-docs](./.agents/skills/grill-with-docs/SKILL.md): interview to sharpen a plan, recording ADRs and glossary terms.
- [to-spec](./.agents/skills/to-spec/SKILL.md): turn the conversation into a spec issue.
- [to-tickets](./.agents/skills/to-tickets/SKILL.md): break a spec into vertical-slice tickets with blocking edges.
- [implement](./.agents/skills/implement/SKILL.md): implement a spec or tickets with one agent, sequentially.
- [implement-spec](./.agents/skills/implement-spec/SKILL.md): implement a spec with parallel subagents on an integration branch.

### Model-invoked

- [grilling](./.agents/skills/grilling/SKILL.md): relentless interview about a plan or decision.
- [domain-modeling](./.agents/skills/domain-modeling/SKILL.md): maintain `GLOSSARY.md` and ADRs.
- [research](./.agents/skills/research/SKILL.md): investigate a question against primary sources.
- [prototype](./.agents/skills/prototype/SKILL.md): throwaway prototype to answer a design question.
- [tdd](./.agents/skills/tdd/SKILL.md): test-driven development.
- [codebase-design](./.agents/skills/codebase-design/SKILL.md): vocabulary for designing deep modules.
- [code-review](./.agents/skills/code-review/SKILL.md): review a diff against repo standards and the spec.
- [pr](./.agents/skills/pr/SKILL.md): write a PR body.
- [diagnosing-bugs](./.agents/skills/diagnosing-bugs/SKILL.md): diagnosis loop for hard bugs and regressions.
- [document-feature](./.agents/skills/document-feature/SKILL.md): document what was built in `docs/features/`, with diagrams and a changelog tied to the spec. Offered by the agent after the last ticket.

## Rules

- [conventional-commits](./.agents/rules/conventional-commits.md)
- [document-after-implementation](./.agents/rules/document-after-implementation.md)
