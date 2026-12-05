import type { Corpus } from "./corpus";
import { embed, type Embeddings } from "./embed";
import type { RecommendationsRepository } from "./repository";
import { shortlist, type Options } from "./shortlist";

type Draft = { title: string; abstract: string; keywords: string[]; authorIds: string[]; options: Options };

export function createCreateSubmission(dependencies: {
  repository: Pick<RecommendationsRepository, "create">;
  corpus: Corpus;
  embeddings: Embeddings;
}) {
  const { repository, corpus, embeddings } = dependencies;

  /** Saves a submission with its shortlist, and returns its id. Throws `EmbeddingFailed`. */
  return async function createSubmission(userId: string, { authorIds, ...draft }: Draft) {
    const embedded = { embedding: await embed(draft, embeddings), embeddingModel: embeddings.model };
    const [reviewers, found] = await Promise.all([
      shortlist({ ...embedded, options: draft.options, authorIds }, corpus),
      corpus.findAuthorsById(authorIds),
    ]);
    const authors = authorIds.flatMap((id) => found.find((author) => author.id === id) ?? []);
    return repository.create({ userId, ...draft, ...embedded, authors, shortlist: reviewers });
  };
}
