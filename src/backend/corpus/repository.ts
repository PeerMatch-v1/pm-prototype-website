import { and, asc, cosineDistance, count, desc, eq, inArray, isNotNull, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import { db } from "../kernel/db";
import { EMBEDDING_DIMENSIONS } from "../kernel/embedding-dimensions";
import {
  article,
  articleKeyword,
  articleTopic,
  author,
  authorship,
  authorshipInstitution,
  education,
  institution,
  keyword,
  topic,
} from "./schema";

/** The name or field of an article's primary topic. */
// A subquery, because an article imported twice can keep an old primary topic.
const primaryTopic = (column: typeof topic.name | typeof topic.field) =>
  db
    .select({ value: column })
    .from(articleTopic)
    .innerJoin(topic, eq(topic.id, articleTopic.topicId))
    .where(and(eq(articleTopic.articleId, article.id), articleTopic.isPrimary))
    .orderBy(desc(articleTopic.score), asc(topic.id))
    .limit(1);

const primaryField = () => sql<string | null>`(${primaryTopic(topic.field)})`;

/** Every article, most cited first. */
async function findArticles() {
  return db
    .select({
      id: article.id,
      title: article.title,
      abstract: article.abstract,
      doi: article.doi,
      publicationYear: article.publicationYear,
      citedByCount: article.citedByCount,
      topic: sql<string | null>`(${primaryTopic(topic.name)})`,
      field: primaryField(),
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

/** Where each institution with a known location is. Names are what articles call them. */
async function findPlaces() {
  return db
    .selectDistinctOn([institution.name], {
      name: institution.name,
      countryCode: institution.countryCode,
      city: institution.city,
      latitude: sql<number>`${institution.latitude}`,
      longitude: sql<number>`${institution.longitude}`,
    })
    .from(institution)
    .where(and(isNotNull(institution.latitude), isNotNull(institution.longitude)))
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

/** Every article embedded with the model, closest to the embedding first. A match goes from 0 to 1. */
async function rankArticles(embedding: number[], embeddingModel: string) {
  const distance = cosineDistance(article.embedding, embedding);
  return db
    .select({
      id: article.id,
      title: article.title,
      match: sql<number>`greatest(0, 1 - (${distance}))`.mapWith(Number),
    })
    .from(article)
    .where(eq(article.embeddingModel, embeddingModel))
    .orderBy(distance, asc(article.id));
}

/** Every article embedded with the model, closest to the embedding first, with what a search filters by. */
async function rankArticlesForSearch(embedding: number[], embeddingModel: string) {
  const distance = cosineDistance(article.embedding, embedding);
  return db
    .select({
      id: article.id,
      title: article.title,
      match: sql<number>`greatest(0, 1 - (${distance}))`.mapWith(Number),
      publicationYear: article.publicationYear,
      citedByCount: article.citedByCount,
      field: primaryField(),
    })
    .from(article)
    .where(eq(article.embeddingModel, embeddingModel))
    .orderBy(distance, asc(article.id));
}

/** The fields of the articles' primary topics, with the most articles first. */
async function listFields() {
  const fields = db.select({ field: primaryField().as("field") }).from(article).as("fields");
  const rows = await db
    .select({ field: fields.field })
    .from(fields)
    .where(isNotNull(fields.field))
    .groupBy(fields.field)
    .orderBy(desc(count()), asc(fields.field));
  return rows.flatMap(({ field }) => field ?? []);
}

/** The articles with these ids, with what a search shows of them. */
async function findArticleSummaries(ids: string[]) {
  return db
    .select({
      id: article.id,
      title: article.title,
      abstract: article.abstract,
      publicationYear: article.publicationYear,
      citedByCount: article.citedByCount,
      field: primaryField(),
    })
    .from(article)
    .where(inArray(article.id, ids));
}

/** The articles with these ids. */
async function findArticlesById(ids: string[]) {
  return db
    .select({
      id: article.id,
      title: article.title,
      abstract: article.abstract,
      publicationYear: article.publicationYear,
    })
    .from(article)
    .where(inArray(article.id, ids));
}

/** The authors of these articles, in their published order. */
async function findAuthorsOf(articleIds: string[]) {
  const educationTitles = db
    .select({ title: education.roleTitle })
    .from(education)
    .where(and(eq(education.authorId, author.id), isNotNull(education.roleTitle)));

  return db
    .select({
      articleId: authorship.articleId,
      id: author.id,
      name: author.name,
      position: authorship.position,
      publicationCount: author.publicationCount,
      // What they wrote for each education.
      educationTitles: sql<string[]>`array(${educationTitles})`,
    })
    .from(authorship)
    .innerJoin(author, eq(author.id, authorship.authorId))
    .where(inArray(authorship.articleId, articleIds))
    .orderBy(asc(authorship.position), asc(author.id));
}

/** The authors with these ids. */
async function findAuthorsById(ids: string[]) {
  return db.select({ id: author.id, name: author.name }).from(author).where(inArray(author.id, ids));
}

/** The ids of everyone on an article with one of these authors, them included. */
async function findCoAuthorIds(authorIds: string[]) {
  const theirs = db
    .select({ id: authorship.articleId })
    .from(authorship)
    .where(inArray(authorship.authorId, authorIds));
  const rows = await db
    .selectDistinct({ id: authorship.authorId })
    .from(authorship)
    .where(inArray(authorship.articleId, theirs));
  return rows.map(({ id }) => id);
}

/** Text in lowercase and without accents. */
const folded = (text: SQLWrapper | string) =>
  sql`regexp_replace(normalize(lower(${text}::text), NFD), '[\\u0300-\\u036f]', '', 'g')`;

/** A few authors whose name has every word, with what tells people of the same name apart. */
async function findAuthorsByName(words: string[], limit: number) {
  const institutionName = db
    .select({ name: institution.name })
    .from(authorshipInstitution)
    .innerJoin(institution, eq(institution.id, authorshipInstitution.institutionId))
    .where(eq(authorshipInstitution.authorId, author.id))
    .orderBy(asc(institution.name))
    .limit(1);
  const articleTitle = db
    .select({ title: article.title })
    .from(authorship)
    .innerJoin(article, eq(article.id, authorship.articleId))
    .where(eq(authorship.authorId, author.id))
    .orderBy(desc(article.citedByCount), asc(article.id))
    .limit(1);

  return db
    .select({
      id: author.id,
      name: author.name,
      publicationCount: author.publicationCount,
      institution: sql<string | null>`(${institutionName})`,
      article: sql<string | null>`(${articleTitle})`,
    })
    .from(author)
    .where(and(...words.map((word) => sql`strpos(${folded(author.name)}, ${folded(word)}) > 0`)))
    .orderBy(sql`${author.publicationCount} desc nulls last`, asc(author.name), asc(author.id))
    .limit(limit);
}

/** The institutions each author had on these articles, with where they are. */
async function findInstitutionsOf(articleIds: string[]) {
  return db
    .select({
      articleId: authorshipInstitution.articleId,
      authorId: authorshipInstitution.authorId,
      name: institution.name,
      countryCode: institution.countryCode,
      city: institution.city,
      latitude: institution.latitude,
      longitude: institution.longitude,
    })
    .from(authorshipInstitution)
    .innerJoin(institution, eq(institution.id, authorshipInstitution.institutionId))
    .where(inArray(authorshipInstitution.articleId, articleIds))
    .orderBy(asc(institution.name));
}

/**
 * The share of articles that use each term, and the share of those that have it in their
 * keywords. A term also stands for its plural. Leaves out terms no article uses.
 */
async function measureTerms(terms: string[]) {
  const wordsOf = (text: SQL) => sql`unnest(tsvector_to_array(to_tsvector('simple', ${text})))`;
  const { rows } = await db.execute<{ term: string; usage: number; keywordShare: number }>(sql`
    with form as (
      select term, unnest(array[term, term || 's']) as word
      from jsonb_array_elements_text(${JSON.stringify(terms)}::jsonb) term
    ),
    text_word as (
      select ${article.id} as id, ${wordsOf(sql`${article.title} || ' ' || coalesce(${article.abstract}, '')`)} as word
      from ${article}
    ),
    keyword_word as (
      select ${articleKeyword.articleId} as id, ${wordsOf(sql`${keyword.name}`)} as word
      from ${articleKeyword} join ${keyword} on ${keyword.id} = ${articleKeyword.keywordId}
    ),
    in_text as (select distinct term, id from text_word join form using (word)),
    in_keywords as (select distinct term, id from keyword_word join form using (word))
    select term,
      count(*)::float / (select count(*) from ${article}) as usage,
      count(in_keywords.id)::float / count(*) as "keywordShare"
    from in_text left join in_keywords using (term, id)
    group by term`);
  return rows;
}

/** How the corpus use cases reach the database. `index.ts` injects it. */
export const corpusRepository = {
  findArticles,
  findAuthors,
  findInstitutions,
  findPlaces,
  findSimilarArticles,
  rankArticles,
  rankArticlesForSearch,
  listFields,
  findArticlesById,
  findArticleSummaries,
  findAuthorsOf,
  findAuthorsById,
  findCoAuthorIds,
  findAuthorsByName,
  findInstitutionsOf,
  measureTerms,
};

export type CorpusRepository = typeof corpusRepository;
