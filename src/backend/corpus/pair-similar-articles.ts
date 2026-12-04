import type { CorpusRepository } from "./repository";

const PER_ARTICLE = 3;

export function createPairSimilarArticles(repository: Pick<CorpusRepository, "findSimilarArticles">) {
  /** Pairs every article with the few most similar to it. Each pair appears once. */
  return async function pairSimilarArticles() {
    const pairs = new Map<string, [string, string]>();
    for (const { articleId, similarId } of await repository.findSimilarArticles(PER_ARTICLE)) {
      const pair: [string, string] = articleId < similarId ? [articleId, similarId] : [similarId, articleId];
      pairs.set(pair.join(" "), pair);
    }
    return [...pairs.values()];
  };
}
