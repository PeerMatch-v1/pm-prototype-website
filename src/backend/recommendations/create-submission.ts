import type { Corpus } from "./corpus";
import { embed, type Embeddings } from "./embed";
import type { RecommendationsRepository } from "./repository";
import { shortlist, type Options } from "./shortlist";

type Draft = { title: string; abstract: string; keywords: string[]; options: Options };

export function createCreateSubmission(dependencies: {
  repository: Pick<RecommendationsRepository, "create">;
  corpus: Corpus;
  embeddings: Embeddings;
}) {
  const { repository, corpus, embeddings } = dependencies;

  /** Saves a submission with its shortlist, and returns its id. Throws `EmbeddingFailed`. */
  return async function createSubmission(userId: string, draft: Draft) {
    const embedding = await embed(draft, embeddings);
    const embeddingModel = embeddings.model;
    return repository.create({
      userId,
      ...draft,
      embedding,
      embeddingModel,
      shortlist: await shortlist(embedding, embeddingModel, draft.options, corpus),
    });
  };
}
