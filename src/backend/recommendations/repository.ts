import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../kernel/db";
import { shortlistedReviewer, submission, submissionAuthor } from "./schema";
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
  const { articles: articleCount, reviewersPerArticle } = options;
  await db.batch([
    db.insert(submission).values({ id, ...values, articleCount, reviewersPerArticle }),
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

  const { articleCount, reviewersPerArticle, ...values } = saved;
  return { ...values, options: { articles: articleCount, reviewersPerArticle }, authors, shortlist };
}

type Run = Pick<SavedSubmission, "embedding" | "embeddingModel" | "options" | "shortlist">;

/** Replaces the shortlist of a submission, with what it came from. */
async function replaceShortlist(id: string, { embedding, embeddingModel, options, shortlist }: Run) {
  const { articles: articleCount, reviewersPerArticle } = options;
  await db.batch([
    db
      .update(submission)
      .set({ embedding, embeddingModel, articleCount, reviewersPerArticle })
      .where(eq(submission.id, id)),
    db.delete(shortlistedReviewer).where(eq(shortlistedReviewer.submissionId, id)),
    ...insertShortlist(id, shortlist),
  ]);
}

/** How the recommendations use cases reach the database. `index.ts` injects it. */
export const recommendationsRepository = { create, list, find, replaceShortlist };

export type RecommendationsRepository = typeof recommendationsRepository;
