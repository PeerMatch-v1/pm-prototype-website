import { scoreAuthors } from "./author-score";
import type { Article, Author, Corpus } from "./corpus";
import { highestLevel } from "./education-level";
import { describeMatch } from "./match";
import type { RecommendationsRepository } from "./repository";
import { sharedTerms, termsOf } from "./shared-terms";
import { findConflicts, isCopy, withoutCopies } from "./shortlist";

/** How many of the closest articles a reviewer's other articles are looked for in. */
const CLOSE_ARTICLES = 20;

/** The first located institution the author had on the article. */
function institutionOf({ institutions }: Author) {
  const located = institutions.find(({ latitude, longitude }) => latitude !== null && longitude !== null);
  return located ?? institutions[0] ?? null;
}

/** How many articles have each percentage, from 0 to 100. */
function countMatches(ranked: { match: number }[]) {
  const counts = new Array<number>(101).fill(0);
  for (const { match } of ranked) counts[describeMatch(match).percentage]++;
  return counts;
}

/** The authors of an article in their published order, with what chose among them. */
function compareAuthors(article: Article, conflicts: Set<string>) {
  return scoreAuthors(article.authors)
    .sort((a, b) => a.position - b.position)
    .map(({ id, name, position, education, publicationCount, score }) => ({
      id,
      name,
      place: position + 1,
      education,
      publicationCount,
      score,
      hasConflict: conflicts.has(id),
    }));
}

export function createOpenSubmission(dependencies: {
  repository: Pick<RecommendationsRepository, "find">;
  corpus: Corpus;
}) {
  const { repository, corpus } = dependencies;

  /**
   * A submission of the user with its saved shortlist. The reasons for each reviewer come
   * from the current corpus, so they can change when the shortlist doesn't.
   */
  return async function openSubmission(userId: string, id: string) {
    const submission = await repository.find(userId, id);
    if (!submission) return undefined;
    const { title, abstract, keywords, authors, options, shortlist, embedding, embeddingModel } = submission;

    const [everyArticle, termUses, conflicts] = await Promise.all([
      corpus.rankArticles(embedding, embeddingModel),
      corpus.measureTerms(termsOf(submission)),
      findConflicts(authors.flatMap((author) => author.id ?? []), corpus),
    ]);
    const ranked = withoutCopies(everyArticle);
    const close = ranked.slice(0, CLOSE_ARTICLES);
    const articleIds = [...new Set(shortlist.map(({ articleId }) => articleId))];
    const described = await corpus.describeArticles([...new Set([...articleIds, ...close.map((article) => article.id)])]);
    const articleById = new Map(described.map((article) => [article.id, article]));

    const reviewers = shortlist.flatMap(({ authorId, articleId, match }) => {
      const article = articleById.get(articleId);
      const author = article?.authors.find((author) => author.id === authorId);
      if (!article || !author) return [];

      const otherArticles = close.flatMap((other) => {
        const known = articleById.get(other.id);
        if (!known?.authors.some((author) => author.id === authorId) || isCopy(known, article)) return [];
        const { id, title, publicationYear } = known;
        return { id, title, publicationYear, match: describeMatch(other.match) };
      });
      return {
        id: author.id,
        name: author.name,
        institution: institutionOf(author),
        education: highestLevel(author.educationTitles),
        match: describeMatch(match),
        articleId,
        otherArticles,
      };
    });

    const articles = articleIds.flatMap((articleId) => {
      const article = articleById.get(articleId);
      if (!article) return [];
      const index = ranked.findIndex((other) => isCopy(other, article));
      return {
        id: article.id,
        title: article.title,
        abstract: article.abstract,
        publicationYear: article.publicationYear,
        place: index < 0 ? null : index + 1,
        sharedTerms: sharedTerms(submission, article, termUses),
        authors: compareAuthors(article, conflicts),
      };
    });

    return {
      id,
      title,
      abstract,
      keywords,
      authors: authors.map(({ name }) => name),
      options,
      reviewers,
      articles,
      matchCounts: countMatches(ranked),
    };
  };
}
