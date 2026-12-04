import { and, asc, desc, eq, exists, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "../kernel/db";
import { article, articleTopic, author, authorship, authorshipInstitution, institution, topic } from "./schema";

const PAGE_SIZE = 25;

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

/** The authors of each article, in their published order. */
async function authorsOf(articleIds: string[]) {
  const [authors, institutions] = await Promise.all([
    db
      .select({ articleId: authorship.articleId, id: author.id, name: author.name })
      .from(authorship)
      .innerJoin(author, eq(author.id, authorship.authorId))
      .where(inArray(authorship.articleId, articleIds))
      .orderBy(asc(authorship.position), asc(author.id)),
    db
      .select({
        articleId: authorshipInstitution.articleId,
        authorId: authorshipInstitution.authorId,
        name: institution.name,
      })
      .from(authorshipInstitution)
      .innerJoin(institution, eq(institution.id, authorshipInstitution.institutionId))
      .where(inArray(authorshipInstitution.articleId, articleIds))
      .orderBy(asc(institution.name)),
  ]);

  return (articleId: string) =>
    authors
      .filter((a) => a.articleId === articleId)
      .map(({ id, name }) => ({
        id,
        name,
        institutions: institutions.filter((i) => i.articleId === articleId && i.authorId === id).map((i) => i.name),
      }));
}

/** One page of the articles that match, most cited first. */
export async function listArticles({ query, page }: { query: string; page: number }) {
  const where = matches(query);
  // A subquery, because an article imported twice can keep an old primary topic.
  const primaryTopic = db
    .select({ name: topic.name })
    .from(articleTopic)
    .innerJoin(topic, eq(topic.id, articleTopic.topicId))
    .where(and(eq(articleTopic.articleId, article.id), articleTopic.isPrimary))
    .orderBy(desc(articleTopic.score))
    .limit(1);

  const [total, articles] = await Promise.all([
    db.$count(article, where),
    db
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
      .where(where)
      .orderBy(desc(article.citedByCount), asc(article.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
  ]);

  const authors = articles.length > 0 ? await authorsOf(articles.map((a) => a.id)) : () => [];
  return {
    articles: articles.map((a) => ({ ...a, authors: authors(a.id) })),
    page,
    pageSize: PAGE_SIZE,
    total,
  };
}
