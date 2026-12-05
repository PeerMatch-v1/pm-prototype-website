import {
  siBetterauth,
  siDrizzle,
  siLangchain,
  siMaplibre,
  siMaptiler,
  siNeon,
  siNextdotjs,
  siOpenrouter,
  siPostgresql,
  siReact,
  siTailwindcss,
  siTypescript,
  siVercel,
  siVitest,
  siZod,
  type SimpleIcon,
} from "simple-icons";

export type Layer = "frontend" | "backend" | "data" | "tooling";

export const LAYERS: { id: Layer; name: string; short: string; text: string }[] = [
  { id: "frontend", name: "Frontend", short: "Frontend", text: "What runs in your browser." },
  { id: "backend", name: "Backend", short: "Backend", text: "The endpoints and the matching." },
  { id: "data", name: "Data and sign-in", short: "Data", text: "Where everything is stored." },
  { id: "tooling", name: "Language, tests and hosting", short: "Tooling", text: "What holds it all together." },
];

export type Tool = {
  name: string;
  logos: SimpleIcon[];
  version?: string;
  layer: Layer;
  use: string;
  why: string;
  where: string;
};

// Versions follow package.json.
export const STACK: Tool[] = [
  {
    name: "Next.js",
    logos: [siNextdotjs],
    version: "16.5",
    layer: "frontend",
    use: "Pages and the /api/v1 endpoints in one app, with the App Router and Turbopack.",
    why: "One repository and one deploy while the product is still an MVP.",
    where: "src/app",
  },
  {
    name: "React",
    logos: [siReact],
    version: "19.3",
    layer: "frontend",
    use: "Every screen: the article explorer, the submission form, the shortlist.",
    why: "Suspense lets each page show a loading state while its data arrives from the API.",
    where: "src/frontend",
  },
  {
    name: "Tailwind CSS",
    logos: [siTailwindcss],
    version: "4.3",
    layer: "frontend",
    use: "Theme tokens and utilities under our own design system.",
    why: "Quick to style without a reset fighting the design system's base styles.",
    where: "src/app/globals.css",
  },
  {
    name: "MapLibre + MapTiler",
    logos: [siMaplibre, siMaptiler],
    version: "6.21",
    layer: "frontend",
    use: "The world maps of articles and reviewers.",
    why: "Open-source WebGL maps; MapTiler serves the tiles and styles.",
    where: "src/frontend/articles/world-map.tsx",
  },
  {
    name: "Zod",
    logos: [siZod],
    version: "4.6",
    layer: "backend",
    use: "Checks every request, response, corpus run and model answer.",
    why: "Its schemas are the contract, the only code the frontend and backend share.",
    where: "src/contract",
  },
  {
    name: "LangChain + OpenRouter",
    logos: [siLangchain, siOpenrouter],
    version: "1.5",
    layer: "backend",
    use: "Embeddings for matching now, chat models for the assistant next.",
    why: "One key for many models, and LangChain keeps switching models a config change.",
    where: "src/backend/kernel/ai.ts",
  },
  {
    name: "Neon Postgres",
    logos: [siNeon, siPostgresql],
    layer: "data",
    use: "Articles, authors, submissions and their embedding vectors.",
    why: "Serverless Postgres with database branches, and vector search for matching.",
    where: "src/backend/kernel/db.ts",
  },
  {
    name: "Drizzle",
    logos: [siDrizzle],
    version: "0.45",
    layer: "data",
    use: "The schema, migrations and typed queries.",
    why: "Queries stay close to SQL, and migrations are plain files we review.",
    where: "drizzle/",
  },
  {
    name: "Neon Auth",
    logos: [siNeon, siBetterauth],
    version: "0.8",
    layer: "data",
    use: "Sign-in with Google.",
    why: "Hosted Better Auth: no auth server to run, and users per database branch.",
    where: "src/backend/kernel/auth.ts",
  },
  {
    name: "TypeScript",
    logos: [siTypescript],
    version: "5",
    layer: "tooling",
    use: "One language from the browser to the database queries.",
    why: "Types flow from the contract to both sides, so a changed field breaks the build, not production.",
    where: "everywhere",
  },
  {
    name: "Vitest",
    logos: [siVitest],
    version: "5.1",
    layer: "tooling",
    use: "Unit tests for the rules in each domain.",
    why: "Fast and native to TypeScript; runs with build and lint on every pull request.",
    where: "*.test.ts",
  },
  {
    name: "Vercel",
    logos: [siVercel],
    layer: "tooling",
    use: "Hosting, with a preview deployment for every pull request.",
    why: "Built for Next.js, so there is nothing to configure.",
    where: "vercel.com",
  },
];
