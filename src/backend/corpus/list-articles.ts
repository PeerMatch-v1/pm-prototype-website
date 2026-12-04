import type { CorpusRepository } from "./repository";

export function createListArticles(repository: Pick<CorpusRepository, "findArticles" | "findAuthors" | "findInstitutions">) {
  /** Every article, each with its authors. */
  return async function listArticles() {
    const [articles, authors, institutions] = await Promise.all([
      repository.findArticles(),
      repository.findAuthors(),
      repository.findInstitutions(),
    ]);

    const authorsOf = Map.groupBy(authors, ({ articleId }) => articleId);
    const institutionsOf = Map.groupBy(institutions, ({ articleId, authorId }) => `${articleId} ${authorId}`);

    return articles.map((article) => ({
      ...article,
      authors: (authorsOf.get(article.id) ?? []).map(({ id, name }) => ({
        id,
        name,
        institutions: (institutionsOf.get(`${article.id} ${id}`) ?? []).map((institution) => institution.name),
      })),
    }));
  };
}
