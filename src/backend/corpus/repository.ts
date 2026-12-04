import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../kernel/db";
import {
  article,
  articleTopic,
  author,
  authorship,
  authorshipInstitution,
  EMBEDDING_DIMENSIONS,
  institution,
  topic,
} from "./schema";

/** Every article, most cited first. */
async function findArticles() {
  // A subquery, because an article imported twice can keep an old primary topic.
  const primaryTopic = (column: typeof topic.name | typeof topic.field) =>
    db
      .select({ value: column })
      .from(articleTopic)
      .innerJoin(topic, eq(topic.id, articleTopic.topicId))
      .where(and(eq(articleTopic.articleId, article.id), articleTopic.isPrimary))
      .orderBy(desc(articleTopic.score), asc(topic.id))
      .limit(1);

  return db
    .select({
      id: article.id,
      title: article.title,
      abstract: article.abstract,
      doi: article.doi,
      publicationYear: article.publicationYear,
      citedByCount: article.citedByCount,
      topic: sql<string | null>`(${primaryTopic(topic.name)})`,
      field: sql<string | null>`(${primaryTopic(topic.field)})`,
    })
    .from(article)
    .orderBy(desc(article.citedByCount), asc(article.id));
}

/** The authors of every article, in their published order. */
async function findAuthors() {
  return db
    .select({ articleId: authorship.articleId, id: author.id, name: author.name })
    .from(authorship)
    .innerJoin(author, eq(author.id, authorship.authorId))
    .orderBy(asc(authorship.position), asc(author.id));
}

/** The institutions each author had on each article. */
async function findInstitutions() {
  return db
    .select({
      articleId: authorshipInstitution.articleId,
      authorId: authorshipInstitution.authorId,
      name: institution.name,
    })
    .from(authorshipInstitution)
    .innerJoin(institution, eq(institution.id, authorshipInstitution.institutionId))
    .orderBy(asc(institution.name));
}

/** Each article with the ones whose text is closest to its own. */
async function findSimilarArticles(perArticle: number) {
  // Reading the embeddings once, as half precision, makes this several times faster.
  const { rows } = await db.execute<{ articleId: string; similarId: string }>(sql`
    with embedded as materialized (
      select ${article.id} as id, ${article.title} as title, ${article.embeddingModel} as model,
        ${article.embedding}::halfvec(${sql.raw(String(EMBEDDING_DIMENSIONS))}) as embedding
      from ${article}
    )
    select a.id as "articleId", closest.id as "similarId"
    from embedded a
    cross join lateral (
      select b.id from embedded b
      -- The corpus has some articles twice, which would only link to their copy.
      where b.id <> a.id and b.title <> a.title
        -- Embeddings of different models can't be compared.
        and b.model = a.model
      order by b.embedding <=> a.embedding, b.id
      limit ${perArticle}
    ) closest`);
  return rows;
}

/** How the corpus use cases reach the database. `index.ts` injects it. */
export const corpusRepository = { findArticles, findAuthors, findInstitutions, findSimilarArticles };

export type CorpusRepository = typeof corpusRepository;
