import {
  boolean,
  doublePrecision,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  unique,
  vector,
} from "drizzle-orm/pg-core";

// Ids are the ones in the corpus JSON: OpenAlex URLs, except for authors
// OpenAlex names without an id, which are `name-only:<article>:<position>`.

// Sized for text-embedding-3-small. Changing OPENROUTER_EMBEDDING_MODEL means
// embedding every article again.
export const EMBEDDING_DIMENSIONS = 1536;

export const article = pgTable("article", {
  id: text("id").primaryKey(),
  doi: text("doi"),
  title: text("title").notNull(),
  abstract: text("abstract"),
  type: text("type").notNull(),
  publicationYear: integer("publication_year").notNull(),
  citedByCount: integer("cited_by_count").notNull(),
  fwci: doublePrecision("fwci"),
  // From 0 to 1.
  citationPercentile: doublePrecision("citation_percentile"),
  isTop10Percent: boolean("is_top_10_percent"),
  isTop1Percent: boolean("is_top_1_percent"),
  embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
  // Embeddings of different models can't be compared.
  embeddingModel: text("embedding_model").notNull(),
});

export const author = pgTable("author", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  // Not unique: OpenAlex sometimes splits one person into two authors.
  orcid: text("orcid"),
  publicationCount: integer("publication_count"),
});

export const authorship = pgTable(
  "authorship",
  {
    articleId: text("article_id")
      .notNull()
      .references(() => article.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => author.id, { onDelete: "cascade" }),
    // The author's place in the article's published order, from 0.
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.articleId, table.authorId] }),
    index("authorship_authorId_idx").on(table.authorId),
  ],
);

export const institution = pgTable("institution", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  ror: text("ror"),
  type: text("type"),
  countryCode: text("country_code"),
  region: text("region"),
  city: text("city"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
});

export const authorshipInstitution = pgTable(
  "authorship_institution",
  {
    articleId: text("article_id").notNull(),
    authorId: text("author_id").notNull(),
    institutionId: text("institution_id")
      .notNull()
      .references(() => institution.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({
      columns: [table.articleId, table.authorId, table.institutionId],
    }),
    foreignKey({
      name: "authorship_institution_authorship_fk",
      columns: [table.articleId, table.authorId],
      foreignColumns: [authorship.articleId, authorship.authorId],
    }).onDelete("cascade"),
  ],
);

export const education = pgTable(
  "education",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    authorId: text("author_id")
      .notNull()
      .references(() => author.id, { onDelete: "cascade" }),
    organization: text("organization").notNull(),
    roleTitle: text("role_title"),
    startYear: integer("start_year"),
    endYear: integer("end_year"),
  },
  (table) => [
    // ORCID records repeat entries, and the year and role can be missing.
    unique("education_entry_unique")
      .on(
        table.authorId,
        table.organization,
        table.roleTitle,
        table.startYear,
        table.endYear,
      )
      .nullsNotDistinct(),
  ],
);

export const topic = pgTable("topic", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  subfield: text("subfield").notNull(),
  field: text("field").notNull(),
  domain: text("domain").notNull(),
});

export const articleTopic = pgTable(
  "article_topic",
  {
    articleId: text("article_id")
      .notNull()
      .references(() => article.id, { onDelete: "cascade" }),
    topicId: text("topic_id")
      .notNull()
      .references(() => topic.id, { onDelete: "cascade" }),
    score: doublePrecision("score").notNull(),
    isPrimary: boolean("is_primary").notNull(),
  },
  (table) => [primaryKey({ columns: [table.articleId, table.topicId] })],
);

export const keyword = pgTable("keyword", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});

export const articleKeyword = pgTable(
  "article_keyword",
  {
    articleId: text("article_id")
      .notNull()
      .references(() => article.id, { onDelete: "cascade" }),
    keywordId: text("keyword_id")
      .notNull()
      .references(() => keyword.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.articleId, table.keywordId] })],
);
