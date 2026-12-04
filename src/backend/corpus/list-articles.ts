import { countArticles, findArticles, findAuthors, findInstitutions } from "./queries";

const PAGE_SIZE = 25;

/** One page of the articles that match, each with its authors. */
export async function listArticles({ query, page }: { query: string; page: number }) {
  const [total, articles] = await Promise.all([
    countArticles(query),
    findArticles(query, { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
  ]);

  const ids = articles.map((article) => article.id);
  const [authors, institutions] = await Promise.all([findAuthors(ids), findInstitutions(ids)]);

  const institutionsOf = (articleId: string, authorId: string) =>
    institutions.filter((i) => i.articleId === articleId && i.authorId === authorId).map((i) => i.name);
  const authorsOf = (articleId: string) =>
    authors
      .filter((author) => author.articleId === articleId)
      .map(({ id, name }) => ({ id, name, institutions: institutionsOf(articleId, id) }));

  return {
    articles: articles.map((article) => ({ ...article, authors: authorsOf(article.id) })),
    page,
    pageSize: PAGE_SIZE,
    total,
  };
}
