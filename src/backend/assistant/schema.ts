import { date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { neonAuthUser } from "../kernel/neon-auth";
import { submission } from "../recommendations/schema";

export const chatMessage = pgTable(
  "chat_message",
  {
    // Also gives the order of the messages.
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    // The model that wrote the message. Null when the user did.
    model: text("model"),
  },
  (table) => [index("chat_message_submissionId_idx").on(table.submissionId)],
);

export const survey = pgTable(
  "survey",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => neonAuthUser.id, { onDelete: "cascade" }),
    // The first question.
    title: text("title").notNull(),
    // The settings, which limit what every search of the survey returns.
    articleCount: integer("article_count").notNull(),
    // Empty for any field.
    fields: text("fields").array().notNull(),
    minCitedBy: integer("min_cited_by"),
    yearFrom: integer("year_from"),
    yearTo: integer("year_to"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("survey_userId_idx").on(table.userId)],
);

/** An article an answer cites, with its match to the answer's search query, from 0 to 1. */
export type Citation = { articleId: string; match: number };

export const surveyMessage = pgTable(
  "survey_message",
  {
    // Also gives the order of the messages.
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    surveyId: uuid("survey_id")
      .notNull()
      .references(() => survey.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    // The model that wrote the message. Null when the user did.
    model: text("model"),
    // What the model searched the corpus with. Null when the user wrote the message, or the model didn't search.
    searchQuery: text("search_query"),
    // Empty when the user wrote the message.
    citations: jsonb("citations").$type<Citation[]>().notNull(),
  },
  (table) => [index("survey_message_surveyId_idx").on(table.surveyId)],
);

/** How many messages a user sent in a UTC day, across surveys and chats. */
export const dailyMessageCount = pgTable(
  "daily_message_count",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => neonAuthUser.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    count: integer("count").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day] })],
);
