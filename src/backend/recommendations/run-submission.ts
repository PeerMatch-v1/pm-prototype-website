import type { Corpus } from "./corpus";
import { embed, type Embeddings } from "./embed";
import { createOpenSubmission } from "./open-submission";
import type { RecommendationsRepository } from "./repository";
import { shortlist, type Options } from "./shortlist";

export function createRunSubmission(dependencies: {
  repository: Pick<RecommendationsRepository, "find" | "replaceShortlist">;
  corpus: Corpus;
  embeddings: Embeddings;
}) {
  const { repository, corpus, embeddings } = dependencies;
  const openSubmission = createOpenSubmission(dependencies);

  /** Replaces the shortlist of the user's submission with one from the current corpus. Throws `EmbeddingFailed`. */
  return async function runSubmission(userId: string, id: string, options: Options) {
    const submission = await repository.find(userId, id);
    if (!submission) return undefined;

    const embeddingModel = embeddings.model;
    const embedding =
      submission.embeddingModel === embeddingModel ? submission.embedding : await embed(submission, embeddings);
    const authorIds = submission.authors.flatMap((author) => author.id ?? []);
    const reviewers = await shortlist({ embedding, embeddingModel, options, authorIds }, corpus);

    await repository.replaceShortlist(id, { embedding, embeddingModel, options, shortlist: reviewers });
    return openSubmission(userId, id);
  };
}
