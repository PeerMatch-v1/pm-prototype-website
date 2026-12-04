import {
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { author } from "../corpus/schema";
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
    // From 0 to 1. The shortlist is ranked by it.
    match: doublePrecision("match").notNull(),
  },
  (table) => [primaryKey({ columns: [table.submissionId, table.authorId] })],
);
