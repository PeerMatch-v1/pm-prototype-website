// The parts of the system and the tour through them, from docs/architecture.md.

export const PARTS = {
  browser: {
    icon: "🖥️",
    title: "Frontend",
    where: "In the browser",
    text: "React pages and components. They never import backend code: everything they show comes from /api/v1.",
    files: "src/app, src/frontend",
  },
  contract: {
    icon: "📜",
    title: "Contract",
    where: "Shared",
    text: "Zod schemas for every request and response. The only code both sides share.",
    files: "src/contract",
  },
  api: {
    icon: "🔌",
    title: "Endpoints",
    where: "/api/v1",
    text: "Each endpoint checks the session and its input, calls one domain function and returns JSON.",
    files: "src/app/api/v1",
  },
  recommendations: {
    icon: "🎯",
    title: "Recommendations",
    where: "Domain",
    text: "Submissions and their shortlists: embedding, ranking, scoring and the conflict check.",
    files: "src/backend/recommendations",
  },
  corpus: {
    icon: "📚",
    title: "Corpus",
    where: "Domain",
    text: "The articles you can browse, their authors, institutions and topics.",
    files: "src/backend/corpus",
  },
  assistant: {
    icon: "💬",
    title: "Assistant",
    where: "Domain · coming soon",
    text: "A chat to refine the shortlist with a model. Only its table exists so far.",
    files: "src/backend/assistant",
  },
  kernel: {
    icon: "⚙️",
    title: "Kernel",
    where: "Shared infrastructure",
    text: "Environment, database connection, AI clients and sign-in, used by every domain.",
    files: "src/backend/kernel",
  },
  neon: {
    icon: "🐘",
    title: "Neon Postgres",
    where: "Database",
    text: "Articles, authors, submissions and their vectors. Drizzle owns the schema.",
    files: "drizzle/",
  },
  auth: {
    icon: "🔑",
    title: "Neon Auth",
    where: "Sign-in",
    text: "Hosted Better Auth. Users live in the neon_auth schema, which Neon owns.",
    files: "src/backend/kernel/auth.ts",
  },
  openrouter: {
    icon: "🧠",
    title: "OpenRouter",
    where: "AI models",
    text: "Embeddings for matching and, soon, chat models for the assistant, through LangChain.",
    files: "src/backend/kernel/ai.ts",
  },
} as const;

export type PartId = keyof typeof PARTS;
export const PART_IDS = Object.keys(PARTS) as PartId[];

/** Where each part sits in the diagram. */
export const PLACES: Record<PartId, { x: number; y: number }> = {
  browser: { x: 0, y: 150 },
  contract: { x: 150, y: 330 },
  api: { x: 300, y: 150 },
  recommendations: { x: 600, y: 20 },
  corpus: { x: 600, y: 150 },
  assistant: { x: 600, y: 280 },
  kernel: { x: 900, y: 150 },
  neon: { x: 1200, y: 20 },
  auth: { x: 1200, y: 150 },
  openrouter: { x: 1200, y: 280 },
};

export type Link = { id: string; from: PartId; to: PartId; side: "right" | "up" | "down"; label?: string; dashed?: boolean };

/** Who calls whom. The side says where the line leaves its source. */
export const LINKS: Link[] = [
  { id: "browser-api", from: "browser", to: "api", side: "right", label: "/api/v1" },
  { id: "contract-browser", from: "contract", to: "browser", side: "up", dashed: true },
  { id: "contract-api", from: "contract", to: "api", side: "up", dashed: true },
  { id: "api-recommendations", from: "api", to: "recommendations", side: "right" },
  { id: "api-corpus", from: "api", to: "corpus", side: "right" },
  { id: "api-assistant", from: "api", to: "assistant", side: "right" },
  { id: "recommendations-corpus", from: "recommendations", to: "corpus", side: "down" },
  { id: "assistant-corpus", from: "assistant", to: "corpus", side: "up" },
  { id: "recommendations-kernel", from: "recommendations", to: "kernel", side: "right" },
  { id: "corpus-kernel", from: "corpus", to: "kernel", side: "right" },
  { id: "assistant-kernel", from: "assistant", to: "kernel", side: "right" },
  { id: "kernel-neon", from: "kernel", to: "neon", side: "right", label: "Drizzle" },
  { id: "kernel-auth", from: "kernel", to: "auth", side: "right" },
  { id: "kernel-openrouter", from: "kernel", to: "openrouter", side: "right", label: "LangChain" },
];

export type Stop = {
  id: string;
  chapter: string;
  title: string;
  text: string;
  /** The parts this stop lights up and zooms to. */
  parts: readonly PartId[];
  /** The links that carry something at this stop. */
  links: readonly string[];
  /** The answer travels back to the browser. */
  back?: boolean;
};

const BIG_PICTURE = "The big picture";
const JOURNEY = "Follow a submission";

/** The tour: first the system, then one submission's way through it. */
export const TOUR: Stop[] = [
  {
    id: "overview",
    chapter: BIG_PICTURE,
    title: "One app, two halves",
    text: "PeerMatch is a single Next.js app with its own database. Inside, a frontend and a backend only talk over HTTP, so the backend could serve another frontend tomorrow.",
    parts: PART_IDS,
    links: [],
  },
  {
    id: "frontend",
    chapter: BIG_PICTURE,
    title: "The frontend asks, the endpoints answer",
    text: "Pages in the browser call /api/v1. Both sides agree on every request and response through one shared contract written in Zod.",
    parts: ["browser", "contract", "api"],
    links: ["browser-api", "contract-browser", "contract-api"],
  },
  {
    id: "domains",
    chapter: BIG_PICTURE,
    title: "The backend is split by domain",
    text: "Recommendations, corpus and the assistant each own their tables and expose one entry point. They call each other, never each other's tables.",
    parts: ["api", "recommendations", "corpus", "assistant"],
    links: ["api-recommendations", "api-corpus", "api-assistant", "recommendations-corpus", "assistant-corpus"],
  },
  {
    id: "outside",
    chapter: BIG_PICTURE,
    title: "A kernel reaches the outside world",
    text: "One shared kernel holds the database connection, sign-in and the AI clients. Neon stores the data and the users, OpenRouter runs the models.",
    parts: ["kernel", "neon", "auth", "openrouter"],
    links: ["recommendations-kernel", "corpus-kernel", "assistant-kernel", "kernel-neon", "kernel-auth", "kernel-openrouter"],
  },
  {
    id: "submit",
    chapter: JOURNEY,
    title: "You submit an article",
    text: "Title, abstract, keywords and authors go to /api/v1/submissions. Zod checks the request before anything else runs.",
    parts: ["browser", "contract", "api"],
    links: ["browser-api", "contract-api"],
  },
  {
    id: "embed",
    chapter: JOURNEY,
    title: "It becomes a vector",
    text: "An embedding model on OpenRouter turns the text into a list of numbers that captures what the article is about.",
    parts: ["api", "recommendations", "kernel", "openrouter"],
    links: ["api-recommendations", "recommendations-kernel", "kernel-openrouter"],
  },
  {
    id: "search",
    chapter: JOURNEY,
    title: "Close articles are found",
    text: "Postgres compares that vector with every article in the corpus and returns the closest ones first.",
    parts: ["recommendations", "corpus", "kernel", "neon"],
    links: ["recommendations-corpus", "corpus-kernel", "kernel-neon"],
  },
  {
    id: "score",
    chapter: JOURNEY,
    title: "Their authors are scored",
    text: "Authors of the closest articles become candidates, weighted by author position, education and publications.",
    parts: ["recommendations"],
    links: [],
  },
  {
    id: "filter",
    chapter: JOURNEY,
    title: "Conflicts are left out",
    text: "The submission's own authors and anyone who wrote a paper with them are removed.",
    parts: ["recommendations", "corpus"],
    links: ["recommendations-corpus"],
  },
  {
    id: "shortlist",
    chapter: JOURNEY,
    title: "You read a ranked shortlist",
    text: "Reviewers come back ranked by match, on a map, each with the article that put them there.",
    parts: ["browser", "api", "recommendations"],
    links: ["browser-api", "api-recommendations"],
    back: true,
  },
];
