import { scoreAuthors } from "./author-score";
import type { Corpus } from "./corpus";

export type Options = {
  /** How many of the closest articles to take reviewers from. */
  articles: number;
  /** The most reviewers to take from one article. */
  reviewersPerArticle: number;
};

export type Shortlisted = { authorId: string; articleId: string; match: number };

type Titled = { title: string };
const titleKey = ({ title }: Titled) => title.trim().toLowerCase();

/** The corpus has some articles twice, with the same title. */
export const isCopy = (a: Titled, b: Titled) => titleKey(a) === titleKey(b);

/** Keeps the closest copy of each article. */
export function withoutCopies<T extends Titled>(ranked: T[]) {
  const closest = new Map<string, T>();
  for (const article of ranked) {
    if (!closest.has(titleKey(article))) closest.set(titleKey(article), article);
  }
  return [...closest.values()];
}

/** The ids of the submission authors and everyone who shares an article with them. */
export async function findConflicts(authorIds: string[], corpus: Corpus) {
  if (authorIds.length === 0) return new Set<string>();
  return new Set([...authorIds, ...(await corpus.findCoAuthorIds(authorIds))]);
}

type Search = { embedding: number[]; embeddingModel: string; options: Options; authorIds: string[] };

/**
 * Takes reviewers from the authors of the closest articles, closest first. The author score
 * chooses among the authors. The submission's authors and their co-authors are left out.
 */
export async function shortlist({ embedding, embeddingModel, options, authorIds }: Search, corpus: Corpus) {
  const ranked = withoutCopies(await corpus.rankArticles(embedding, embeddingModel)).slice(0, options.articles);
  const articles = await corpus.describeArticles(ranked.map(({ id }) => id));
  const conflicts = await findConflicts(authorIds, corpus);
  const authorsOf = new Map(articles.map(({ id, authors }) => [id, authors]));

  const reviewers = new Map<string, Shortlisted>();
  for (const { id: articleId, match } of ranked) {
    const available = scoreAuthors(authorsOf.get(articleId) ?? []).filter(
      ({ id }) => !reviewers.has(id) && !conflicts.has(id),
    );
    for (const { id: authorId } of available.slice(0, options.reviewersPerArticle)) {
      reviewers.set(authorId, { authorId, articleId, match });
    }
  }
  return [...reviewers.values()];
}
