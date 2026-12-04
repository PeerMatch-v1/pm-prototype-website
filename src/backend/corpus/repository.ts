import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../kernel/db";
import { article, articleTopic, author, authorship, authorshipInstitution, institution, topic } from "./schema";

/** Every article, most cited first. */
async function findArticles() {
  // A subquery, because an article imported twice can keep an old primary topic.
  const primaryTopic = db
    .select({ name: topic.name })
    .from(articleTopic)
    .innerJoin(topic, eq(topic.id, articleTopic.topicId))
    .where(and(eq(articleTopic.articleId, article.id), articleTopic.isPrimary))
    .orderBy(desc(articleTopic.score))
    .limit(1);

  return db
    .select({
      id: article.id,
      title: article.title,
      abstract: article.abstract,
      doi: article.doi,
      publicationYear: article.publicationYear,
      citedByCount: article.citedByCount,
      topic: sql<string | null>`(${primaryTopic})`,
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

/** How the corpus use cases reach the database. `index.ts` injects it. */
export const corpusRepository = { findArticles, findAuthors, findInstitutions };

export type CorpusRepository = typeof corpusRepository;
