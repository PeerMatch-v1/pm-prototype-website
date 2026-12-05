import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { EMBEDDING_DIMENSIONS } from "@/backend/kernel/embedding-dimensions";

const corpusFile = z.object({
  articles: z.array(
    z.object({
      id: z.string(),
      doi: z.string().nullable(),
      title: z.string(),
      abstract: z.string().nullable(),
      type: z.string(),
      publication_year: z.int(),
      cited_by_count: z.int(),
      fwci: z.number().nullable(),
      citation_percentile: z
        .object({ value: z.number(), top_10_percent: z.boolean(), top_1_percent: z.boolean() })
        .nullable(),
    }),
  ),
  authors: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      orcid: z.string().nullable(),
      works_count: z.int().nullable(),
    }),
  ),
  authorships: z.array(z.object({ article_id: z.string(), author_id: z.string() })),
  institutions: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      ror: z.string().nullable(),
      type: z.string().nullable(),
      country_code: z.string().nullable(),
      region: z.string().nullable(),
      city: z.string().nullable(),
      latitude: z.number().nullable(),
      longitude: z.number().nullable(),
    }),
  ),
  authorship_institutions: z.array(
    z.object({ article_id: z.string(), author_id: z.string(), institution_id: z.string() }),
  ),
  education: z.array(
    z.object({
      author_id: z.string(),
      organization: z.string(),
      role_title: z.string().nullable(),
      start_year: z.int().nullable(),
      end_year: z.int().nullable(),
    }),
  ),
  topics: z.array(
    z.object({
      article_id: z.string(),
      topic_id: z.string(),
      name: z.string(),
      score: z.number(),
      subfield: z.string(),
      field: z.string(),
      domain: z.string(),
      is_primary: z.boolean(),
    }),
  ),
  keywords: z.array(z.object({ article_id: z.string(), keyword_id: z.string(), name: z.string() })),
});

const embeddingsFile = z.object({
  model: z.string().min(1),
  embeddings: z.array(z.object({ article_id: z.string(), embedding: z.array(z.number()).length(EMBEDDING_DIMENSIONS) })),
});

async function readJson<T>(folder: string, name: string, schema: z.ZodType<T>): Promise<T> {
  const path = join(folder, name);
  const text = await readFile(path, "utf8").catch(() => {
    throw new Error(`Invalid run: ${path} not found`);
  });
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Invalid run: ${path} is not valid JSON`);
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new Error(`Invalid run: ${path} has wrong values\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/** Keeps the first of the items that share a key. Runs repeat some entries. */
function uniqueBy<T>(items: T[], key: (item: T) => unknown[]): T[] {
  const first = new Map<string, T>();
  for (const item of items) {
    const id = JSON.stringify(key(item));
    if (!first.has(id)) first.set(id, item);
  }
  return [...first.values()];
}

/** Stops a run whose entries refer to something the run doesn't have. */
function checkReferences(run: z.infer<typeof corpusFile>) {
  const articles = new Set(run.articles.map((a) => a.id));
  const authors = new Set(run.authors.map((a) => a.id));
  const institutions = new Set(run.institutions.map((i) => i.id));
  const authorshipId = (a: { article_id: string; author_id: string }) => `${a.author_id} on ${a.article_id}`;
  const authorships = new Set(run.authorships.map(authorshipId));

  const check = (list: string, ids: string[], known: Set<string>) => {
    const unknown = ids.find((id) => !known.has(id));
    if (unknown) throw new Error(`Invalid run: ${list} refer to ${unknown}, which is not in the run`);
  };
  check("authorships", run.authorships.map((a) => a.article_id), articles);
  check("authorships", run.authorships.map((a) => a.author_id), authors);
  check("authorship_institutions", run.authorship_institutions.map(authorshipId), authorships);
  check("authorship_institutions", run.authorship_institutions.map((a) => a.institution_id), institutions);
  check("education", run.education.map((e) => e.author_id), authors);
  check("topics", run.topics.map((t) => t.article_id), articles);
  check("keywords", run.keywords.map((k) => k.article_id), articles);
}

/** Numbers each article's authors from 0, in the order the run lists them. */
function withPositions(authorships: { article_id: string; author_id: string }[]) {
  const authorsSoFar = new Map<string, number>();
  return authorships.map(({ article_id, author_id }) => {
    const position = authorsSoFar.get(article_id) ?? 0;
    authorsSoFar.set(article_id, position + 1);
    return { articleId: article_id, authorId: author_id, position };
  });
}

/**
 * Reads and checks a corpus run, the folder corpus-bootstrap-script writes.
 * Returns the rows of each corpus table, or throws when the run is invalid.
 */
export async function readRun(folder: string) {
  const run = await readJson(folder, "corpus.json", corpusFile);
  const { model, embeddings } = await readJson(folder, "embeddings.json", embeddingsFile);
  checkReferences(run);

  const embeddingByArticle = new Map(embeddings.map((e) => [e.article_id, e.embedding]));
  const embeddingOf = (articleId: string) => {
    const embedding = embeddingByArticle.get(articleId);
    if (!embedding) throw new Error(`Invalid run: article ${articleId} has no embedding`);
    return embedding;
  };

  return {
    articles: uniqueBy(run.articles, (a) => [a.id]).map((a) => ({
      id: a.id,
      doi: a.doi,
      title: a.title,
      abstract: a.abstract,
      type: a.type,
      publicationYear: a.publication_year,
      citedByCount: a.cited_by_count,
      fwci: a.fwci,
      citationPercentile: a.citation_percentile?.value ?? null,
      isTop10Percent: a.citation_percentile?.top_10_percent ?? null,
      isTop1Percent: a.citation_percentile?.top_1_percent ?? null,
      embedding: embeddingOf(a.id),
      embeddingModel: model,
    })),
    authors: uniqueBy(run.authors, (a) => [a.id]).map((a) => ({
      id: a.id,
      name: a.name,
      orcid: a.orcid,
      publicationCount: a.works_count,
    })),
    authorships: withPositions(uniqueBy(run.authorships, (a) => [a.article_id, a.author_id])),
    institutions: uniqueBy(run.institutions, (i) => [i.id]).map(({ country_code, ...institution }) => ({
      ...institution,
      countryCode: country_code,
    })),
    authorshipInstitutions: uniqueBy(run.authorship_institutions, (a) => [
      a.article_id,
      a.author_id,
      a.institution_id,
    ]).map((a) => ({
      articleId: a.article_id,
      authorId: a.author_id,
      institutionId: a.institution_id,
    })),
    education: uniqueBy(run.education, (e) => [
      e.author_id,
      e.organization,
      e.role_title,
      e.start_year,
      e.end_year,
    ]).map((e) => ({
      authorId: e.author_id,
      organization: e.organization,
      roleTitle: e.role_title,
      startYear: e.start_year,
      endYear: e.end_year,
    })),
    topics: uniqueBy(run.topics, (t) => [t.topic_id]).map((t) => ({
      id: t.topic_id,
      name: t.name,
      subfield: t.subfield,
      field: t.field,
      domain: t.domain,
    })),
    articleTopics: uniqueBy(run.topics, (t) => [t.article_id, t.topic_id]).map((t) => ({
      articleId: t.article_id,
      topicId: t.topic_id,
      score: t.score,
      isPrimary: t.is_primary,
    })),
    keywords: uniqueBy(run.keywords, (k) => [k.keyword_id]).map((k) => ({
      id: k.keyword_id,
      name: k.name,
    })),
    articleKeywords: uniqueBy(run.keywords, (k) => [k.article_id, k.keyword_id]).map((k) => ({
      articleId: k.article_id,
      keywordId: k.keyword_id,
    })),
  };
}

export type CorpusRun = Awaited<ReturnType<typeof readRun>>;
