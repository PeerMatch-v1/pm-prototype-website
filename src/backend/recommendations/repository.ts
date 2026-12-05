import { and, asc, eq } from "drizzle-orm";
import { db } from "../kernel/db";
import { shortlistedReviewer, submission } from "./schema";
import type { Options, Shortlisted } from "./shortlist";

export type NewSubmission = {
  userId: string;
  title: string;
  abstract: string;
  keywords: string[];
  options: Options;
  embedding: number[];
  embeddingModel: string;
  /** In order. */
  shortlist: Shortlisted[];
};

export type SavedSubmission = Omit<NewSubmission, "userId"> & { id: string };

function insertShortlist(submissionId: string, shortlist: Shortlisted[]) {
  if (shortlist.length === 0) return [];
  return [db.insert(shortlistedReviewer).values(shortlist.map((reviewer, position) => ({ submissionId, position, ...reviewer })))];
}

/** Saves a submission with its shortlist, and returns its id. */
async function create({ options, shortlist, ...values }: NewSubmission) {
  const id = crypto.randomUUID();
  const { articles: articleCount, reviewersPerArticle } = options;
  await db.batch([
    db.insert(submission).values({ id, ...values, articleCount, reviewersPerArticle }),
    ...insertShortlist(id, shortlist),
  ]);
  return id;
}

/** A submission, when it belongs to the user. */
async function find(userId: string, id: string): Promise<SavedSubmission | undefined> {
  const [[saved], shortlist] = await db.batch([
    db
      .select()
      .from(submission)
      .where(and(eq(submission.id, id), eq(submission.userId, userId))),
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
  return { ...values, options: { articles: articleCount, reviewersPerArticle }, shortlist };
}

/** How the recommendations use cases reach the database. `index.ts` injects it. */
export const recommendationsRepository = { create, find };

export type RecommendationsRepository = typeof recommendationsRepository;
