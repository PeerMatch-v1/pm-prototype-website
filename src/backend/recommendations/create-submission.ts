import type { Corpus } from "./corpus";
import { embed, EmbeddingFailed, type Embeddings } from "./embed";
import type { RecommendationsRepository } from "./repository";
import { shortlist, type Options } from "./shortlist";

/** How many submissions a user can create in a UTC day. Each one is embedded. */
export const DAILY_SUBMISSION_LIMIT = 20;

/** The user created every submission they can today, in UTC. */
export class DailySubmissionLimitReached extends Error {
  constructor() {
    super(`A user can create ${DAILY_SUBMISSION_LIMIT} submissions a day`);
  }
}

type Draft = { title: string; abstract: string; keywords: string[]; authorIds: string[]; options: Options };

export function createCreateSubmission(dependencies: {
  repository: Pick<RecommendationsRepository, "create" | "reserveSubmission" | "refundSubmission">;
  corpus: Corpus;
  embeddings: Embeddings;
  clock: () => Date;
}) {
  const { repository, corpus, embeddings, clock } = dependencies;

  /**
   * Saves a submission with its shortlist, and returns its id. It counts on today's limit before
   * it is embedded, and is given back when the embedding fails. Throws `DailySubmissionLimitReached`
   * and `EmbeddingFailed`.
   */
  return async function createSubmission(userId: string, { authorIds, ...draft }: Draft) {
    const day = clock().toISOString().slice(0, 10);
    if (!(await repository.reserveSubmission(userId, day, DAILY_SUBMISSION_LIMIT))) throw new DailySubmissionLimitReached();

    let embedding: number[];
    try {
      embedding = await embed(draft, embeddings);
    } catch (error) {
      if (error instanceof EmbeddingFailed) await repository.refundSubmission(userId, day);
      throw error;
    }
    const embedded = { embedding, embeddingModel: embeddings.model };
    const [reviewers, found] = await Promise.all([
      shortlist({ ...embedded, options: draft.options, authorIds }, corpus),
      corpus.findAuthorsById(authorIds),
    ]);
    const authors = authorIds.flatMap((id) => found.find((author) => author.id === id) ?? []);
    return repository.create({ userId, ...draft, ...embedded, authors, shortlist: reviewers });
  };
}
