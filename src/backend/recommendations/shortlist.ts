import { scoreAuthors } from "./author-score";
import type { Corpus } from "./corpus";
import { isInRange, type Range } from "./range";

export type Options = {
  /** How many of the closest articles to take reviewers from. */
  articles: number;
  /** The most reviewers to take from one article. */
  reviewersPerArticle: number;
  /** Without one, reviewers can be anywhere. */
  range?: Range;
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
 * With a range, only articles with an author in it count.
 */
export async function shortlist({ embedding, embeddingModel, options, authorIds }: Search, corpus: Corpus) {
  const { range } = options;
  const everyArticle = withoutCopies(await corpus.rankArticles(embedding, embeddingModel));
  // Any article can be among the closest with an author in range.
  const candidates = range ? everyArticle : everyArticle.slice(0, options.articles);
  const articles = await corpus.describeArticles(candidates.map(({ id }) => id));
  const conflicts = await findConflicts(authorIds, corpus);
  const authorsOf = new Map(articles.map(({ id, authors }) => [id, authors]));
  const ranked = candidates
    .filter(({ id }) => !range || authorsOf.get(id)?.some((author) => isInRange(author, range)))
    .slice(0, options.articles);

  const reviewers = new Map<string, Shortlisted>();
  for (const { id: articleId, match } of ranked) {
    const available = scoreAuthors(authorsOf.get(articleId) ?? []).filter(
      (author) => !reviewers.has(author.id) && !conflicts.has(author.id) && isInRange(author, range),
    );
    for (const { id: authorId } of available.slice(0, options.reviewersPerArticle)) {
      reviewers.set(authorId, { authorId, articleId, match });
    }
  }
  return [...reviewers.values()];
}
