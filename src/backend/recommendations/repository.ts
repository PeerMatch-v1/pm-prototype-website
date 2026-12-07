import { and, asc, desc, eq, lt, sql } from "drizzle-orm";
import { db } from "../kernel/db";
import { dailySubmissionCount, shortlistedReviewer, submission, submissionAuthor } from "./schema";
import type { Options, Shortlisted } from "./shortlist";

export type NewSubmission = {
  userId: string;
  title: string;
  abstract: string;
  keywords: string[];
  /** Without an id, the person is no longer in the corpus. */
  authors: { id: string | null; name: string }[];
  options: Options;
  embedding: number[];
  embeddingModel: string;
  /** In order. */
  shortlist: Shortlisted[];
};

export type SavedSubmission = Omit<NewSubmission, "userId"> & { id: string };

type OptionColumns = Pick<
  typeof submission.$inferSelect,
  "articleCount" | "reviewersPerArticle" | "rangeLatitude" | "rangeLongitude" | "rangeKilometers"
>;

const columnsFrom = ({ articles, reviewersPerArticle, range }: Options): OptionColumns => ({
  articleCount: articles,
  reviewersPerArticle,
  // Null, because Drizzle keeps the old value of a column that is undefined.
  rangeLatitude: range?.latitude ?? null,
  rangeLongitude: range?.longitude ?? null,
  rangeKilometers: range?.kilometers ?? null,
});

function optionsFrom(columns: OptionColumns): Options {
  const { articleCount: articles, reviewersPerArticle, rangeLatitude, rangeLongitude, rangeKilometers } = columns;
  if (rangeLatitude === null || rangeLongitude === null || rangeKilometers === null) return { articles, reviewersPerArticle };
  const range = { latitude: rangeLatitude, longitude: rangeLongitude, kilometers: rangeKilometers };
  return { articles, reviewersPerArticle, range };
}

function insertAuthors(submissionId: string, authors: NewSubmission["authors"]) {
  if (authors.length === 0) return [];
  return [
    db
      .insert(submissionAuthor)
      .values(authors.map(({ id: authorId, name }, position) => ({ submissionId, position, authorId, name }))),
  ];
}

function insertShortlist(submissionId: string, shortlist: Shortlisted[]) {
  if (shortlist.length === 0) return [];
  return [db.insert(shortlistedReviewer).values(shortlist.map((reviewer, position) => ({ submissionId, position, ...reviewer })))];
}

/** Saves a submission with its shortlist, and returns its id. */
async function create({ options, authors, shortlist, ...values }: NewSubmission) {
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(submission).values({ id, ...values, ...columnsFrom(options) }),
    ...insertAuthors(id, authors),
    ...insertShortlist(id, shortlist),
  ]);
  return id;
}

/** The user's submissions, newest first. */
async function list(userId: string) {
  const rows = await db
    .select({ id: submission.id, title: submission.title, createdAt: submission.createdAt })
    .from(submission)
    .where(eq(submission.userId, userId))
    .orderBy(desc(submission.createdAt), asc(submission.id));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

/** A submission, when it belongs to the user. */
async function find(userId: string, id: string): Promise<SavedSubmission | undefined> {
  const [[saved], authors, shortlist] = await db.batch([
    db
      .select()
      .from(submission)
      .where(and(eq(submission.id, id), eq(submission.userId, userId))),
    db
      .select({ id: submissionAuthor.authorId, name: submissionAuthor.name })
      .from(submissionAuthor)
      .where(eq(submissionAuthor.submissionId, id))
      .orderBy(asc(submissionAuthor.position)),
    db
      .select({
        authorId: shortlistedReviewer.authorId,
        articleId: shortlistedReviewer.articleId,
        match: shortlistedReviewer.match,
      })
      .from(shortlistedReviewer)
      .where(eq(shortlistedReviewer.submissionId, id))
      .orderBy(asc(shortlistedReviewer.position)),
  ]);
  if (!saved) return undefined;

  return { ...saved, options: optionsFrom(saved), authors, shortlist };
}

type Run = Pick<SavedSubmission, "embedding" | "embeddingModel" | "options" | "shortlist">;

/** Replaces the shortlist of a submission, with what it came from. */
async function replaceShortlist(id: string, { embedding, embeddingModel, options, shortlist }: Run) {
  await db.batch([
    db
      .update(submission)
      .set({ embedding, embeddingModel, ...columnsFrom(options) })
      .where(eq(submission.id, id)),
    db.delete(shortlistedReviewer).where(eq(shortlistedReviewer.submissionId, id)),
    ...insertShortlist(id, shortlist),
  ]);
}

/**
 * Counts a submission on the day, in one statement, unless the user already created `limit`.
 * True when it was counted. Parallel calls can't both take the last submission.
 */
async function reserveSubmission(userId: string, day: string, limit: number) {
  const counted = await db
    .insert(dailySubmissionCount)
    .values({ userId, day, count: 1 })
    .onConflictDoUpdate({
      target: [dailySubmissionCount.userId, dailySubmissionCount.day],
      set: { count: sql`${dailySubmissionCount.count} + 1` },
      setWhere: lt(dailySubmissionCount.count, limit),
    })
    .returning({ count: dailySubmissionCount.count });
  return counted.length > 0;
}

/** Gives back a submission counted on the day. The count never goes below 0. */
async function refundSubmission(userId: string, day: string) {
  await db
    .update(dailySubmissionCount)
    .set({ count: sql`greatest(${dailySubmissionCount.count} - 1, 0)` })
    .where(and(eq(dailySubmissionCount.userId, userId), eq(dailySubmissionCount.day, day)));
}

/** How the recommendations use cases reach the database. `index.ts` injects it. */
export const recommendationsRepository = { create, list, find, replaceShortlist, reserveSubmission, refundSubmission };

export type RecommendationsRepository = typeof recommendationsRepository;
