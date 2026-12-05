import type { CorpusRepository } from "./repository";

export function createDescribeArticles(
  repository: Pick<CorpusRepository, "findArticlesById" | "findAuthorsOf" | "findInstitutionsOf">,
) {
  /** The articles with these ids, each with what is known about its authors. */
  return async function describeArticles(ids: string[]) {
    const [articles, authors, institutions] = await Promise.all([
      repository.findArticlesById(ids),
      repository.findAuthorsOf(ids),
      repository.findInstitutionsOf(ids),
    ]);

    const authorsOf = Map.groupBy(authors, ({ articleId }) => articleId);
    const institutionsOf = Map.groupBy(institutions, ({ articleId, authorId }) => `${articleId} ${authorId}`);

    return articles.map((article) => ({
      ...article,
      authors: (authorsOf.get(article.id) ?? []).map(({ articleId, ...author }) => ({
        ...author,
        institutions: (institutionsOf.get(`${articleId} ${author.id}`) ?? []).map(
          ({ name, countryCode, city, latitude, longitude }) => ({ name, countryCode, city, latitude, longitude }),
        ),
      })),
    }));
  };
}
