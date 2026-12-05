/**
 * One entry per ADR in docs/adr/, in plain words. decisions.test.ts fails when an ADR has no entry here,
 * so a new decision can't be left off the page.
 */
export type Decision = {
  number: string;
  title: string;
  decision: string;
  why: string;
  /** The path from the repository root. */
  file: string;
  /** Numbers of the ADRs this one builds on. */
  buildsOn: string[];
};

export const DECISIONS: Decision[] = [
  {
    number: "0001",
    title: "Feature docs live in docs/features/",
    decision: "Every feature gets a folder with a README, technical notes, diagrams and a changelog.",
    why: "A reader can tell both what a feature does and which work shaped it.",
    file: "docs/adr/0001-feature-docs-in-docs-features.md",
    buildsOn: [],
  },
  {
    number: "0002",
    title: "One Next.js app with its own database",
    decision: "The prototype keeps the frontend, the backend and the database in one Next.js app on Neon.",
    why: "It is an MVP built before the full product, so it trades separation for speed.",
    file: "docs/adr/0002-single-nextjs-app-with-its-own-database.md",
    buildsOn: [],
  },
  {
    number: "0003",
    title: "Neon Auth handles sign-in",
    decision: "Sign-in uses Neon's hosted Better Auth instead of running our own.",
    why: "No auth server to maintain, and each database branch gets its own users.",
    file: "docs/adr/0003-neon-auth-for-sign-in.md",
    buildsOn: ["0002"],
  },
  {
    number: "0004",
    title: "The frontend reaches the backend only over HTTP",
    decision: "Pages get their data from /api/v1 and never import backend code.",
    why: "The backend can be designed, and later reused, without this frontend.",
    file: "docs/adr/0004-frontend-reaches-backend-only-over-http.md",
    buildsOn: ["0002"],
  },
];
