import { and, asc, desc, eq, exists, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "../kernel/db";
import { article, articleTopic, author, authorship, authorshipInstitution, institution, topic } from "./schema";

/** Matches articles whose title, or the name of an author, contains the text. */
function matches(text: string) {
  if (!text) return undefined;
  const pattern = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    ilike(article.title, pattern),
    exists(
      db
        .select({ one: sql`1` })
        .from(authorship)
        .innerJoin(author, eq(author.id, authorship.authorId))
        .where(and(eq(authorship.articleId, article.id), ilike(author.name, pattern))),
    ),
  );
}

async function countArticles(text: string) {
  return db.$count(article, matches(text));
}

/** Articles that match the text, most cited first. */
async function findArticles(text: string, { limit, offset }: { limit: number; offset: number }) {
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
    .where(matches(text))
    .orderBy(desc(article.citedByCount), asc(article.id))
    .limit(limit)
    .offset(offset);
}

/** The authors of the articles, in their published order. */
async function findAuthors(articleIds: string[]) {
  return db
    .select({ articleId: authorship.articleId, id: author.id, name: author.name })
    .from(authorship)
    .innerJoin(author, eq(author.id, authorship.authorId))
    .where(inArray(authorship.articleId, articleIds))
    .orderBy(asc(authorship.position), asc(author.id));
}

/** The institutions each author had on each of the articles. */
async function findInstitutions(articleIds: string[]) {
  return db
    .select({
      articleId: authorshipInstitution.articleId,
      authorId: authorshipInstitution.authorId,
      name: institution.name,
    })
    .from(authorshipInstitution)
    .innerJoin(institution, eq(institution.id, authorshipInstitution.institutionId))
    .where(inArray(authorshipInstitution.articleId, articleIds))
    .orderBy(asc(institution.name));
}

/** How the corpus use cases reach the database. `index.ts` injects it. */
export const corpusRepository = { countArticles, findArticles, findAuthors, findInstitutions };

export type CorpusRepository = typeof corpusRepository;
