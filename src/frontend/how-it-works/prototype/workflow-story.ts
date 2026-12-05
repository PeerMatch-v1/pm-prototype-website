// PROTOTYPE: throwaway. One made-up feature taken through the whole workflow, from a question to a merge.
// Every workflow variant tells this same story.

export const FEATURE = "Exclude a reviewer from a shortlist";

export type Question = { ask: string; options: string[]; answer: number; why: string };

export const OPENING = "Editors should be able to exclude a reviewer from a shortlist.";

export const QUESTIONS: Question[] = [
  {
    ask: "Should an exclusion apply to this submission only, or to every submission of that editor?",
    options: ["This submission only", "Every submission"],
    answer: 0,
    why: "A conflict is usually about one manuscript.",
  },
  {
    ask: "When a reviewer is excluded, should the next best one take their place?",
    options: ["Yes, refill the shortlist", "No, just hide them"],
    answer: 0,
    why: "Editors expect ten names to choose from.",
  },
  {
    ask: "Must the editor give a reason?",
    options: ["Optional note", "Required reason", "No reason"],
    answer: 0,
    why: "Useful for the audit trail, but it shouldn't slow anyone down.",
  },
];

export const GLOSSARY_NOTE = "Added “Exclusion” to GLOSSARY.md: a reviewer an editor removed from one submission's shortlist.";

export const SPEC = {
  number: 41,
  title: "Exclude reviewers from a shortlist",
  milestone: "Reviewer exclusions",
  mode: "implement-spec",
  problem: "Editors find reviewers they can't invite (a known conflict, a recent refusal) and have no way to remove them.",
  stories: [
    "As an editor, I exclude a reviewer from one submission's shortlist.",
    "As an editor, I see the next best reviewer take their place.",
    "As an editor, I add an optional note to say why.",
  ],
  outOfScope: "Exclusions across every submission; undoing an exclusion.",
};

export type Ticket = { number: number; title: string; blockedBy: number[]; wave: number; area: string };

export const TICKETS: Ticket[] = [
  { number: 42, title: "Store exclusions per submission", blockedBy: [], wave: 1, area: "backend" },
  { number: 43, title: "POST /api/v1/submissions/:id/exclusions", blockedBy: [42], wave: 2, area: "api" },
  { number: 44, title: "Refill the shortlist after an exclusion", blockedBy: [42], wave: 2, area: "backend" },
  { number: 45, title: "Exclude button and note dialog", blockedBy: [43, 44], wave: 3, area: "frontend" },
];

/** What the agent working on each ticket prints, red, green, refactor. */
export const AGENT_LOGS: Record<number, string[]> = {
  42: [
    "✗ test: an excluded reviewer is saved with its note",
    "+ exclusions table, migration 0007",
    "✓ 3 tests pass",
  ],
  43: [
    "✗ test: 401 without a session, 404 for another user's submission",
    "+ contract: ExcludeReviewerRequest (Zod)",
    "✓ 6 tests pass",
  ],
  44: [
    "✗ test: shortlist keeps 10 after an exclusion",
    "+ shortlist() skips excluded authors",
    "✓ 5 tests pass",
  ],
  45: [
    "✗ test: the dialog sends the note",
    "+ Exclude button, dialog, optimistic update",
    "✓ 4 tests pass",
  ],
};

export const REVIEW_FINDINGS = [
  { axis: "Standards", result: "pass", text: "Follows the domain rules: exclusions live in recommendations, read through its index.ts." },
  { axis: "Spec", result: "fixed", text: "A 2,000-character note was accepted. Now capped at 500, with a test." },
];

export const PR = {
  number: 46,
  title: "feat(recommendations): exclude reviewers from a shortlist",
  branch: "feat/reviewer-exclusions",
  added: 412,
  removed: 38,
  files: [
    { path: "src/backend/recommendations/exclude.ts", added: 64, removed: 0 },
    { path: "src/backend/recommendations/shortlist.ts", added: 18, removed: 6 },
    { path: "src/app/api/v1/submissions/[id]/exclusions/route.ts", added: 41, removed: 0 },
    { path: "src/contract/submissions.ts", added: 12, removed: 0 },
    { path: "src/frontend/submissions/exclude-dialog.tsx", added: 88, removed: 0 },
    { path: "drizzle/0007_exclusions.sql", added: 14, removed: 0 },
  ],
  diff: [
    { kind: " ", text: "export async function shortlist({ embedding, options, authorIds }: Search, corpus: Corpus) {" },
    { kind: "-", text: "  const conflicts = await findConflicts(authorIds, corpus);" },
    { kind: "+", text: "  const conflicts = await findConflicts(authorIds, corpus);" },
    { kind: "+", text: "  for (const id of options.excluded ?? []) conflicts.add(id);" },
    { kind: " ", text: "  const reviewers = takeReviewers(articles, conflicts, options);" },
  ],
};

export const HUMAN_REVIEW = {
  comment: { author: "you", file: "exclude-dialog.tsx", text: "Can we call it “note” instead of “reason”? It's optional." },
  reply: { author: "agent", text: "Renamed everywhere, in 3f2a1c9." },
};

export type Gate = { id: string; name: string; tool: string; detail: string; failsFirst?: { log: string; fix: string } };

export const GATES: Gate[] = [
  { id: "lint", name: "Lint", tool: "ESLint", detail: "0 problems, frontend never imports backend" },
  { id: "types", name: "Type check", tool: "TypeScript", detail: "0 errors across 214 files" },
  {
    id: "tests",
    name: "Tests",
    tool: "Vitest",
    detail: "131 passed",
    failsFirst: {
      log: "✗ refill keeps 10 reviewers when the corpus is small (expected 10, got 9)",
      fix: "Agent fixed it in a1b9e02: take one more article when an author is excluded.",
    },
  },
  { id: "build", name: "Build", tool: "next build", detail: "Compiled in 41s" },
  { id: "preview", name: "Preview", tool: "Vercel", detail: "Deployed to a preview URL" },
];

export const MERGE = {
  how: "Squash and merge",
  closes: ["#41", "#42", "#43", "#44", "#45"],
  deploy: "Production deploy on Vercel",
};
