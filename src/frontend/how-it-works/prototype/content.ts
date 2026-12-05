// PROTOTYPE: throwaway. The words every variant of the How it works page shows.
// The real page reads the ADRs from docs/adr/; here they are copied by hand.

export const REPO_HOME = "https://github.com/PeerMatch-v1/pm-prototype-website";
export const REPO = `${REPO_HOME}/blob/main`;

/** What happens from submitting an article to reading the shortlist. */
export const JOURNEY = [
  {
    id: "submit",
    title: "You submit an article",
    short: "Submit",
    text: "Title, abstract, keywords and authors go to /api/v1/submissions. Zod checks the request before anything else runs.",
    icon: "📄",
  },
  {
    id: "embed",
    title: "It becomes a vector",
    short: "Embed",
    text: "An embedding model on OpenRouter turns the text into a list of numbers that captures what the article is about.",
    icon: "🧭",
  },
  {
    id: "search",
    title: "Close articles are found",
    short: "Search",
    text: "Postgres compares that vector with every article in the corpus and returns the closest ones first.",
    icon: "🔎",
  },
  {
    id: "score",
    title: "Their authors are scored",
    short: "Score",
    text: "Authors of the closest articles become candidates, weighted by author position, education and publications.",
    icon: "⚖️",
  },
  {
    id: "filter",
    title: "Conflicts are left out",
    short: "Filter",
    text: "The submission's own authors and anyone who wrote a paper with them are removed.",
    icon: "🚫",
  },
  {
    id: "shortlist",
    title: "You read a ranked shortlist",
    short: "Shortlist",
    text: "Reviewers come back ranked by match, on a map, each with the article that put them there.",
    icon: "🏆",
  },
] as const;

/** The parts of the system, as the architecture diagram shows them. */
export const PARTS = {
  browser: {
    title: "Frontend",
    where: "In the browser",
    text: "React pages and components. They never import backend code: everything they show comes from /api/v1.",
    files: "src/app, src/frontend",
  },
  contract: {
    title: "Contract",
    where: "Shared",
    text: "Zod schemas for every request and response. The only code both sides share.",
    files: "src/contract",
  },
  api: {
    title: "Endpoints",
    where: "/api/v1",
    text: "Each endpoint checks the session and its input, calls one domain function and returns JSON.",
    files: "src/app/api/v1",
  },
  recommendations: {
    title: "Recommendations",
    where: "Domain",
    text: "Submissions and their shortlists: embedding, ranking, scoring and the conflict check.",
    files: "src/backend/recommendations",
  },
  corpus: {
    title: "Corpus",
    where: "Domain",
    text: "The articles you can browse, their authors, institutions and topics.",
    files: "src/backend/corpus",
  },
  assistant: {
    title: "Assistant",
    where: "Domain · coming soon",
    text: "A chat to refine the shortlist with a model. Only its table exists so far.",
    files: "src/backend/assistant",
  },
  kernel: {
    title: "Kernel",
    where: "Shared infrastructure",
    text: "Environment, database connection, AI clients and sign-in, used by every domain.",
    files: "src/backend/kernel",
  },
  neon: {
    title: "Neon Postgres",
    where: "Database",
    text: "Articles, authors, submissions and their vectors. Drizzle owns the schema.",
    files: "drizzle/",
  },
  auth: {
    title: "Neon Auth",
    where: "Sign-in",
    text: "Hosted Better Auth. Users live in the neon_auth schema, which Neon owns.",
    files: "src/backend/kernel/auth.ts",
  },
  openrouter: {
    title: "OpenRouter",
    where: "AI models",
    text: "Embeddings for matching and, soon, chat models for the assistant, through LangChain.",
    files: "src/backend/kernel/ai.ts",
  },
} as const;

export type PartId = keyof typeof PARTS;

export type Tool = {
  name: string;
  /** simple-icons keys, drawn by the page. */
  logos: string[];
  version: string;
  use: string;
  why: string;
  where: string;
  layer: "frontend" | "backend" | "data" | "tooling";
  parts: PartId[];
};

export const STACK: Tool[] = [
  { name: "Next.js", logos: ["nextdotjs"], version: "16.5", layer: "frontend", parts: ["browser", "api"],
    use: "Pages and the /api/v1 endpoints in one app, with the App Router and Turbopack.",
    why: "One repository and one deploy while the product is still an MVP.", where: "src/app" },
  { name: "React", logos: ["react"], version: "19.3", layer: "frontend", parts: ["browser"],
    use: "Every screen: the article explorer, the submission form, the shortlist.",
    why: "Suspense lets each page show a loading state while its data arrives from the API.", where: "src/frontend" },
  { name: "Tailwind CSS", logos: ["tailwindcss"], version: "4.3", layer: "frontend", parts: ["browser"],
    use: "Theme tokens and utilities under our own design system.",
    why: "Quick to style without a reset fighting the design system's base styles.", where: "src/app/globals.css" },
  { name: "MapLibre + MapTiler", logos: ["maplibre", "maptiler"], version: "6.21", layer: "frontend", parts: ["browser"],
    use: "The world maps of articles and reviewers.",
    why: "Open-source WebGL maps; MapTiler serves the tiles and styles.", where: "src/frontend/articles/world-map.tsx" },
  { name: "Zod", logos: ["zod"], version: "4.6", layer: "backend", parts: ["contract", "api"],
    use: "Checks every request, response, corpus run and model answer.",
    why: "Its schemas are the contract, the only code the frontend and backend share.", where: "src/contract" },
  { name: "LangChain + OpenRouter", logos: ["langchain", "openrouter"], version: "1.5", layer: "backend", parts: ["kernel", "openrouter"],
    use: "Embeddings for matching now, chat models for the assistant next.",
    why: "One key for many models, and LangChain keeps switching models a config change.", where: "src/backend/kernel/ai.ts" },
  { name: "Neon Postgres", logos: ["neon", "postgresql"], version: "serverless 1.2", layer: "data", parts: ["neon"],
    use: "Articles, authors, submissions and their embedding vectors.",
    why: "Serverless Postgres with database branches, and vector search for matching.", where: "src/backend/kernel/db.ts" },
  { name: "Drizzle", logos: ["drizzle"], version: "0.45", layer: "data", parts: ["kernel", "neon"],
    use: "The schema, migrations and typed queries.",
    why: "Queries stay close to SQL, and migrations are plain files we review.", where: "drizzle/" },
  { name: "Neon Auth", logos: ["neon", "betterauth"], version: "0.8", layer: "data", parts: ["auth"],
    use: "Sign-in with Google.",
    why: "Hosted Better Auth: no auth server to run, and users per database branch.", where: "src/backend/kernel/auth.ts" },
  { name: "TypeScript", logos: ["typescript"], version: "5", layer: "tooling", parts: ["browser", "contract", "api", "kernel"],
    use: "One language from the browser to the database queries.",
    why: "Types flow from the contract to both sides, so a changed field breaks the build, not production.", where: "everywhere" },
  { name: "Vitest", logos: ["vitest"], version: "5.1", layer: "tooling", parts: ["recommendations", "corpus"],
    use: "Unit tests for the rules in each domain.",
    why: "Fast and native to TypeScript; runs with build and lint on every pull request.", where: "*.test.ts" },
  { name: "Vercel", logos: ["vercel"], version: "", layer: "tooling", parts: ["browser", "api"],
    use: "Hosting, with a preview deployment for every pull request.",
    why: "Built for Next.js, so there is nothing to configure.", where: "vercel.com" },
];

export const DECISIONS = [
  {
    number: "0001",
    title: "Feature docs live in docs/features/",
    decision: "Every feature gets a folder with a README, technical notes, diagrams and a changelog.",
    why: "A reader can tell both what a feature does and which work shaped it.",
    file: "docs/adr/0001-feature-docs-in-docs-features.md",
    refs: [] as string[],
  },
  {
    number: "0002",
    title: "One Next.js app with its own database",
    decision: "The prototype keeps frontend, backend and database in one Next.js app on Neon.",
    why: "It is an MVP built before the full product, so it trades separation for speed.",
    file: "docs/adr/0002-single-nextjs-app-with-its-own-database.md",
    refs: [] as string[],
  },
  {
    number: "0003",
    title: "Neon Auth handles sign-in",
    decision: "Sign-in uses Neon's hosted Better Auth instead of running our own.",
    why: "No auth server to maintain, and each database branch gets its own users.",
    file: "docs/adr/0003-neon-auth-for-sign-in.md",
    refs: ["0002"],
  },
  {
    number: "0004",
    title: "The frontend reaches the backend only over HTTP",
    decision: "Pages get their data from /api/v1 and never import backend code.",
    why: "The backend can be designed, and later reused, without this frontend.",
    file: "docs/adr/0004-frontend-reaches-backend-only-over-http.md",
    refs: ["0002"],
  },
];

/** The AI-assisted workflow, from docs/dev/workflow.md. */
export const WORKFLOW = [
  { id: "align", title: "Align", skill: "grill-with-docs", produces: "GLOSSARY.md and ADRs", text: "An agent interviews us until the scope is clear, and records terms and decisions as it goes.", color: "#dbeafe", ink: "#1e3a8a" },
  { id: "spec", title: "Spec", skill: "to-spec", produces: "Spec issue in a milestone", text: "The conversation becomes a spec, published as a GitHub issue inside its own milestone.", color: "#ede9fe", ink: "#4c1d95" },
  { id: "tickets", title: "Tickets", skill: "to-tickets", produces: "Sub-issues, in order", text: "The spec is cut into vertical slices, with the order they must be built in.", color: "#fce7f3", ink: "#831843" },
  { id: "implement", title: "Implement", skill: "implement · code-review", produces: "Code, tests, review report", text: "Agents build each ticket test-first on a branch, then a review checks it against the standards and the spec.", color: "#fef3c7", ink: "#78350f" },
  { id: "document", title: "Document", skill: "document-feature", produces: "docs/features/ and changelog", text: "The feature's docs, diagrams and changelog are brought up to date.", color: "#dcfce7", ink: "#14532d" },
  { id: "ship", title: "Ship", skill: "pr", produces: "A pull request that passes CI", text: "A pull request runs build, lint and tests, closes the spec and its tickets, and merges.", color: "#ccfbf1", ink: "#134e4a" },
] as const;

export const WORKFLOW_FILE = "docs/dev/workflow.md";
