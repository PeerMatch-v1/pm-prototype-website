import { scoreAuthors } from "./author-score";
import type { Corpus } from "./corpus";

export type Options = {
  /** How many of the closest articles to take reviewers from. */
  articles: number;
  /** The most reviewers to take from one article. */
  reviewersPerArticle: number;
};

export type Shortlisted = { authorId: string; articleId: string; match: number };

/** Keeps the closest of the articles with the same title. The corpus has some articles twice. */
export function withoutCopies<T extends { title: string }>(ranked: T[]) {
  const titles = new Set<string>();
  return ranked.filter(({ title }) => {
    const key = title.trim().toLowerCase();
    return !titles.has(key) && titles.add(key);
  });
}

/** Takes reviewers from the authors of the closest articles, closest first. The author score chooses among the authors. */
export async function shortlist(embedding: number[], embeddingModel: string, options: Options, corpus: Corpus) {
  const ranked = withoutCopies(await corpus.rankArticles(embedding, embeddingModel)).slice(0, options.articles);
  const articles = await corpus.describeArticles(ranked.map(({ id }) => id));
  const authorsOf = new Map(articles.map(({ id, authors }) => [id, authors]));

  const reviewers = new Map<string, Shortlisted>();
  for (const { id: articleId, match } of ranked) {
    const available = scoreAuthors(authorsOf.get(articleId) ?? []).filter(({ id }) => !reviewers.has(id));
    for (const { id: authorId } of available.slice(0, options.reviewersPerArticle)) {
      reviewers.set(authorId, { authorId, articleId, match });
    }
  }
  return [...reviewers.values()];
}
