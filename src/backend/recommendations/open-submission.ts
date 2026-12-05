import type { Author, Corpus } from "./corpus";
import { highestDegree } from "./degree";
import { describeMatch } from "./match";
import type { RecommendationsRepository } from "./repository";

/** The first located institution the author had on the article. */
function institutionOf({ institutions }: Author) {
  const located = institutions.find(({ latitude, longitude }) => latitude !== null && longitude !== null);
  return located ?? institutions[0] ?? null;
}

export function createOpenSubmission(dependencies: {
  repository: Pick<RecommendationsRepository, "find">;
  corpus: Pick<Corpus, "describeArticles">;
}) {
  const { repository, corpus } = dependencies;

  /** A submission of the user with its saved shortlist. */
  return async function openSubmission(userId: string, id: string) {
    const submission = await repository.find(userId, id);
    if (!submission) return undefined;

    const { title, abstract, keywords, authors, options, shortlist } = submission;
    const articles = await corpus.describeArticles(shortlist.map(({ articleId }) => articleId));
    const articleById = new Map(articles.map((article) => [article.id, article]));

    const reviewers = shortlist.flatMap(({ authorId, articleId, match }) => {
      const author = articleById.get(articleId)?.authors.find((author) => author.id === authorId);
      if (!author) return [];
      return {
        id: author.id,
        name: author.name,
        institution: institutionOf(author),
        education: highestDegree(author.educationTitles),
        match: describeMatch(match),
      };
    });
    return { id, title, abstract, keywords, authors: authors.map(({ name }) => name), options, reviewers };
  };
}
