// How one submission becomes a shortlist, stage by stage, from src/backend/recommendations.
// The code is quoted from the repository; the sample data is made up.

/** The models the backend reaches through OpenRouter, set in .env. */
export const MODELS = [
  {
    role: "Embeddings",
    name: "openai/text-embedding-3-small",
    variable: "OPENROUTER_EMBEDDING_MODEL",
    client: "OpenAIEmbeddings from @langchain/openai",
    use: "Turns every article and every submission into 1536 numbers. Changing it means embedding the whole corpus again.",
    status: "In use",
  },
  {
    role: "Chat",
    name: "anthropic/claude-haiku-5.5",
    variable: "OPENROUTER_CHAT_MODEL",
    client: "ChatOpenRouter from @langchain/openrouter",
    use: "Will power the assistant that refines a shortlist in a chat.",
    status: "Coming soon",
  },
] as const;

export const SAMPLE = {
  title: "Lipase immobilization on magnetic nanoparticles for biodiesel production",
  keywords: ["lipase", "immobilization", "biodiesel"],
};

/** A made-up embedding: 1536 numbers between -0.1 and 0.1, the same on every render. */
export const SAMPLE_VECTOR = Array.from({ length: 1536 }, (_, index) => {
  const wave = Math.sin(index * 12.9898) * 43758.5453;
  return Math.round(((wave - Math.floor(wave)) * 0.2 - 0.1) * 1000) / 1000;
});

/** One line of a sample: a label, a value and how it reads. */
export type Row = { label: string; value?: string; note?: string; out?: boolean; best?: boolean };

export type Sample =
  | { kind: "text"; lines: string[] }
  | { kind: "vector"; caption: string }
  | { kind: "rows"; caption: string; rows: Row[] };

export type Stage = {
  id: string;
  short: string;
  title: string;
  text: string;
  why: string;
  /** Where the stage lives, relative to the repository. */
  file: string;
  code: string;
  sample: Sample;
  /** The stage calls a model. */
  ai?: boolean;
  /** In the diagram: the stage's icon, what leaves it, and the service it calls. */
  icon: string;
  output: string;
  service?: "openrouter" | "neon";
};

export const STAGES: Stage[] = [
  {
    id: "text",
    icon: "📝",
    output: "one text",
    short: "Text",
    title: "Your article becomes one text",
    text: "The title, the abstract and the keywords are joined with blank lines between them, the same way every article in the corpus was.",
    why: "An embedding depends on the exact text. Writing submissions like the corpus makes their vectors comparable.",
    file: "src/backend/recommendations/embed.ts",
    code: `const text = [title, abstract, keywords.join(", ")].join("\\n\\n");`,
    sample: {
      kind: "text",
      lines: [SAMPLE.title, "", "Lipases are versatile biocatalysts, but free enzymes are hard to recover…", "", SAMPLE.keywords.join(", ")],
    },
  },
  {
    id: "embed",
    icon: "🔢",
    output: "1536 numbers",
    service: "openrouter",
    short: "Embed",
    title: "LangChain asks OpenRouter for a vector",
    text: "LangChain's OpenAIEmbeddings client sends the text to OpenRouter's OpenAI-compatible endpoint. The model answers with 1536 numbers that capture what the article is about, and Zod checks there are exactly 1536.",
    why: "@langchain/openrouter has no embeddings class, so embeddings go through the OpenAI client with OpenRouter's URL. The user is waiting: the call gives up after 20 seconds and 2 retries, and the page offers to try again.",
    file: "src/backend/kernel/ai.ts",
    code: `export const embeddings = new OpenAIEmbeddings({
  apiKey: env.OPENROUTER_API_KEY,
  model: env.OPENROUTER_EMBEDDING_MODEL,
  stripNewLines: false,
  maxRetries: 2,
  timeout: 20_000,
  configuration: { baseURL: "https://openrouter.ai/api/v1" },
});`,
    sample: { kind: "vector", caption: "embeddings.embedQuery(text)" },
    ai: true,
  },
  {
    id: "search",
    icon: "🔎",
    output: "articles, ranked",
    service: "neon",
    short: "Search",
    title: "Postgres ranks every article",
    text: "pgvector measures the cosine distance between the submission's vector and every article embedded with the same model. The match is one minus that distance, from 0 to 1.",
    why: "Vectors from different models live in different spaces, so only articles from the same model are compared.",
    file: "src/backend/corpus/repository.ts",
    code: `const distance = cosineDistance(article.embedding, embedding);
return db
  .select({
    id: article.id,
    title: article.title,
    match: sql<number>\`greatest(0, 1 - (\${distance}))\`.mapWith(Number),
  })
  .from(article)
  .where(eq(article.embeddingModel, embeddingModel))
  .orderBy(distance, asc(article.id));`,
    sample: {
      kind: "rows",
      caption: "corpus.rankArticles(embedding, model)",
      rows: [
        { label: "Magnetic supports for lipase immobilization", value: "0.82" },
        { label: "Magnetic supports for lipase immobilization", value: "0.81" },
        { label: "Enzymatic transesterification of waste cooking oil", value: "0.77" },
        { label: "Nanoparticle carriers for industrial enzymes", value: "0.71" },
        { label: "…and every other article, closest first" },
      ],
    },
  },
  {
    id: "closest",
    icon: "🧹",
    output: "closest articles",
    short: "Closest",
    title: "Copies go, the closest articles stay",
    text: "Some articles are in the corpus twice, under the same title: only the closest copy is kept. Then the shortlist takes the closest articles, as many as the editor asked for. With a range, only articles with an author within that many kilometers count.",
    why: "A copy would put the same authors on the list twice and push a different article out.",
    file: "src/backend/recommendations/shortlist.ts",
    code: `const everyArticle = withoutCopies(await corpus.rankArticles(embedding, embeddingModel));
const candidates = range ? everyArticle : everyArticle.slice(0, options.articles);`,
    sample: {
      kind: "rows",
      caption: "withoutCopies(ranked).slice(0, options.articles)",
      rows: [
        { label: "Magnetic supports for lipase immobilization", value: "0.82", best: true },
        { label: "Magnetic supports for lipase immobilization", value: "0.81", out: true, note: "a copy" },
        { label: "Enzymatic transesterification of waste cooking oil", value: "0.77", best: true },
        { label: "Nanoparticle carriers for industrial enzymes", value: "0.71", best: true },
      ],
    },
  },
  {
    id: "score",
    icon: "⚖️",
    output: "scored authors",
    short: "Score",
    title: "Authors are scored out of 100",
    text: "Within each article, every author gets up to 50 points for their position in the byline, 30 for their highest degree and 20 for how many papers they have published, on a log scale against the article's most published author.",
    why: "The first author usually did the work. Degrees are read from titles people wrote freely, in several languages, and someone still studying doesn't count as having the degree yet.",
    file: "src/backend/recommendations/author-score.ts",
    code: `const POSITION_POINTS = 50;
const PUBLICATION_POINTS = 20;
const EDUCATION_POINTS: Record<EducationLevel, number> = { doctorate: 30, masters: 18, other: 9 };

const education = highestLevel(author.educationTitles);
const position = POSITION_POINTS / (author.position + 1);
const publications = mostPublications
  ? (PUBLICATION_POINTS * Math.log1p(author.publicationCount ?? 0)) / Math.log1p(mostPublications)
  : 0;`,
    sample: {
      kind: "rows",
      caption: "scoreAuthors(article.authors)",
      rows: [
        { label: "A. Ferreira · 1st · PhD · 64 papers", value: "100", note: "50 + 30 + 20" },
        { label: "R. Okafor · 2nd · MSc · 12 papers", value: "55", note: "25 + 18 + 12" },
        { label: "L. Weber · 3rd · student · 3 papers", value: "32", note: "16.7 + 9 + 6.7" },
      ],
    },
  },
  {
    id: "conflicts",
    icon: "🚫",
    output: "reviewers left",
    short: "Conflicts",
    title: "Conflicts are left out",
    text: "The submission's own authors are removed, and so is everyone who has written an article with them. Each article then gives its best remaining authors, up to the number per article the editor chose, and nobody is listed twice.",
    why: "A co-author can't review fairly. Taking a few authors from each article spreads the shortlist across topics instead of filling it from one lab.",
    file: "src/backend/recommendations/shortlist.ts",
    code: `const available = scoreAuthors(authorsOf.get(articleId) ?? []).filter(
  (author) => !reviewers.has(author.id) && !conflicts.has(author.id) && isInRange(author, range),
);`,
    sample: {
      kind: "rows",
      caption: "findConflicts(authorIds, corpus)",
      rows: [
        { label: "A. Ferreira", value: "100", best: true },
        { label: "R. Okafor", value: "55", out: true, note: "co-author of the submitter" },
        { label: "M. Tanaka", value: "88", best: true },
        { label: "A. Ferreira", value: "70", out: true, note: "already listed" },
      ],
    },
  },
  {
    id: "shortlist",
    icon: "🏆",
    output: "ranked shortlist",
    short: "Shortlist",
    title: "You read a ranked shortlist",
    text: "Reviewers come back closest article first, each with the article that put them there, its match and the terms both texts share. The shortlist is saved with the vector and the model's name.",
    why: "Running the submission again with other options reuses the saved vector, so only a new model costs another call to OpenRouter.",
    file: "src/backend/recommendations/run-submission.ts",
    code: `const embedding =
  submission.embeddingModel === embeddingModel
    ? submission.embedding
    : await embed(submission, embeddings);`,
    sample: {
      kind: "rows",
      caption: "GET /api/v1/submissions/:id",
      rows: [
        { label: "A. Ferreira", value: "82%", note: "Strong · lipase, immobilization" },
        { label: "M. Tanaka", value: "77%", note: "Strong · transesterification, biodiesel" },
        { label: "J. Silva", value: "71%", note: "Strong · nanoparticles, enzymes" },
      ],
    },
  },
];
