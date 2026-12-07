import { and, asc, desc, eq, lt, sql } from "drizzle-orm";
import { db } from "../kernel/db";
import { dailyMessageCount, survey, surveyMessage, type Citation } from "./schema";
import type { SurveySettings } from "./settings";

export type SavedMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** Null when the user wrote it. */
  model: string | null;
  searchQuery: string | null;
  citations: Citation[];
};

export type SavedSurvey = {
  id: string;
  title: string;
  settings: SurveySettings;
  createdAt: string;
  /** In order. */
  messages: SavedMessage[];
};

type Answer = Pick<SavedMessage, "content" | "model" | "searchQuery" | "citations">;

export type NewAnswer = {
  userId: string;
  /** A new survey, which is saved with it, or the id of one. */
  survey: { id: string } | Pick<SavedSurvey, "id" | "title" | "settings">;
  question: string;
  answer: Answer;
};

type SettingColumns = Pick<typeof survey.$inferSelect, "articleCount" | "fields" | "minCitedBy" | "yearFrom" | "yearTo">;

const columnsFrom = ({ articles, ...settings }: SurveySettings): SettingColumns => ({ articleCount: articles, ...settings });

const settingsFrom = ({ articleCount, fields, minCitedBy, yearFrom, yearTo }: SettingColumns): SurveySettings => ({
  articles: articleCount,
  fields,
  minCitedBy,
  yearFrom,
  yearTo,
});

/** How many messages the user sent on the day. */
async function countMessages(userId: string, day: string) {
  const [row] = await db
    .select({ count: dailyMessageCount.count })
    .from(dailyMessageCount)
    .where(and(eq(dailyMessageCount.userId, userId), eq(dailyMessageCount.day, day)));
  return row?.count ?? 0;
}

/**
 * Counts a message on the day, in one statement, unless the user already sent `limit`. True when
 * it was counted. Parallel calls can't both take the last message.
 */
async function reserveMessage(userId: string, day: string, limit: number) {
  const counted = await db
    .insert(dailyMessageCount)
    .values({ userId, day, count: 1 })
    .onConflictDoUpdate({
      target: [dailyMessageCount.userId, dailyMessageCount.day],
      set: { count: sql`${dailyMessageCount.count} + 1` },
      setWhere: lt(dailyMessageCount.count, limit),
    })
    .returning({ count: dailyMessageCount.count });
  return counted.length > 0;
}

/** Gives back a message counted on the day. The count never goes below 0. */
async function refundMessage(userId: string, day: string) {
  await db
    .update(dailyMessageCount)
    .set({ count: sql`greatest(${dailyMessageCount.count} - 1, 0)` })
    .where(and(eq(dailyMessageCount.userId, userId), eq(dailyMessageCount.day, day)));
}

/** Saves a question with its answer, and the survey when it is new. The daily limit counted the question already. */
async function saveAnswer({ userId, survey: target, question, answer }: NewAnswer) {
  const user = { surveyId: target.id, role: "user" as const, content: question, citations: [] };
  const messages = db.insert(surveyMessage).values([user, { surveyId: target.id, role: "assistant", ...answer }]);
  if (!("title" in target)) return void (await messages);

  const { id, title, settings } = target;
  await db.batch([db.insert(survey).values({ id, userId, title, ...columnsFrom(settings) }), messages]);
}

/** The user's surveys, newest first. */
async function listSurveys(userId: string) {
  const rows = await db
    .select({ id: survey.id, title: survey.title, createdAt: survey.createdAt })
    .from(survey)
    .where(eq(survey.userId, userId))
    .orderBy(desc(survey.createdAt), asc(survey.id));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

/** A survey with its messages, when it belongs to the user. */
async function findSurvey(userId: string, id: string): Promise<SavedSurvey | undefined> {
  const [[found], messages] = await db.batch([
    db
      .select()
      .from(survey)
      .where(and(eq(survey.id, id), eq(survey.userId, userId))),
    db
      .select({
        id: surveyMessage.id,
        role: surveyMessage.role,
        content: surveyMessage.content,
        model: surveyMessage.model,
        searchQuery: surveyMessage.searchQuery,
        citations: surveyMessage.citations,
      })
      .from(surveyMessage)
      .where(eq(surveyMessage.surveyId, id))
      .orderBy(asc(surveyMessage.id)),
  ]);
  if (!found) return undefined;
  const { title, createdAt } = found;
  return { id, title, settings: settingsFrom(found), createdAt: createdAt.toISOString(), messages };
}

/** Changes the settings of the user's survey. False when there is no such survey. */
async function changeSettings(userId: string, id: string, settings: SurveySettings) {
  const changed = await db
    .update(survey)
    .set(columnsFrom(settings))
    .where(and(eq(survey.id, id), eq(survey.userId, userId)))
    .returning({ id: survey.id });
  return changed.length > 0;
}

/** Deletes the user's survey with its messages. False when there is no such survey. */
async function deleteSurvey(userId: string, id: string) {
  const deleted = await db
    .delete(survey)
    .where(and(eq(survey.id, id), eq(survey.userId, userId)))
    .returning({ id: survey.id });
  return deleted.length > 0;
}

/** How the assistant use cases reach the database. `index.ts` injects it. */
export const assistantRepository = {
  countMessages,
  reserveMessage,
  refundMessage,
  saveAnswer,
  listSurveys,
  findSurvey,
  changeSettings,
  deleteSurvey,
};

export type AssistantRepository = typeof assistantRepository;
