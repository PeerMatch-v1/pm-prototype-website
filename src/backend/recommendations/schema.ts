import {
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { article, author } from "../corpus/schema";
import { EMBEDDING_DIMENSIONS } from "../kernel/embedding-dimensions";
import { neonAuthUser } from "../kernel/neon-auth";

export const submission = pgTable(
  "submission",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => neonAuthUser.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    abstract: text("abstract").notNull(),
    keywords: text("keywords").array().notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    embeddingModel: text("embedding_model").notNull(),
    // The options behind the saved shortlist.
    articleCount: integer("article_count").notNull(),
    reviewersPerArticle: integer("reviewers_per_article").notNull(),
    // All null when reviewers could be anywhere.
    rangeLatitude: doublePrecision("range_latitude"),
    rangeLongitude: doublePrecision("range_longitude"),
    rangeKilometers: integer("range_kilometers"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("submission_userId_idx").on(table.userId)],
);

export const submissionAuthor = pgTable(
  "submission_author",
  {
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    // Null when the person is not in the corpus, so conflicts can't be checked.
    authorId: text("author_id").references(() => author.id, {
      onDelete: "set null",
    }),
  },
  (table) => [primaryKey({ columns: [table.submissionId, table.position] })],
);

export const excludedReviewer = pgTable(
  "excluded_reviewer",
  {
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => author.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.submissionId, table.authorId] })],
);

export const shortlistedReviewer = pgTable(
  "shortlisted_reviewer",
  {
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => author.id, { onDelete: "cascade" }),
    // The article that led to the reviewer.
    articleId: text("article_id")
      .notNull()
      .references(() => article.id, { onDelete: "cascade" }),
    // The reviewer's place in the shortlist, from 0.
    position: integer("position").notNull(),
    // From 0 to 1.
    match: doublePrecision("match").notNull(),
  },
  (table) => [primaryKey({ columns: [table.submissionId, table.authorId] })],
);

/** How many submissions a user created in a UTC day. */
export const dailySubmissionCount = pgTable(
  "daily_submission_count",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => neonAuthUser.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    count: integer("count").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day] })],
);
