import type { CorpusRepository } from "./repository";

export type SearchFilters = {
  /** How many articles to return. */
  articles: number;
  /** The fields of the articles' primary topic. Empty for any field. */
  fields: string[];
  minCitedBy: number | null;
  /** Publication years, both included. */
  yearFrom: number | null;
  yearTo: number | null;
};

const titleKey = ({ title }: { title: string }) => title.trim().toLowerCase();

export function createSearchArticles(
  repository: Pick<CorpusRepository, "rankArticlesForSearch" | "findArticleSummaries" | "findAuthorsOf">,
) {
  /** The articles with these ids, as a search shows them, in the order of the ids. */
  async function summarizeArticles(ids: string[]) {
    if (ids.length === 0) return [];
    const [articles, authors] = await Promise.all([repository.findArticleSummaries(ids), repository.findAuthorsOf(ids)]);
    const authorsOf = Map.groupBy(authors.toSorted((a, b) => a.position - b.position), ({ articleId }) => articleId);
    const byId = new Map(articles.map((article) => [article.id, article]));
    return ids.flatMap((id) => {
      const article = byId.get(id);
      if (!article) return [];
      return { ...article, authors: (authorsOf.get(id) ?? []).map(({ name }) => name) };
    });
  }

  /**
   * The articles embedded with the model that are closest to the embedding and pass the
   * filters, closest first, with one copy of each. A match goes from 0 to 1.
   */
  async function searchArticles(embedding: number[], embeddingModel: string, filters: SearchFilters) {
    const { articles: count, fields, minCitedBy, yearFrom, yearTo } = filters;
    const seen = new Set<string>();
    const chosen = (await repository.rankArticlesForSearch(embedding, embeddingModel))
      .filter(
        (article) =>
          (fields.length === 0 || (article.field !== null && fields.includes(article.field))) &&
          (minCitedBy === null || article.citedByCount >= minCitedBy) &&
          (yearFrom === null || article.publicationYear >= yearFrom) &&
          (yearTo === null || article.publicationYear <= yearTo),
      )
      .filter((article) => !seen.has(titleKey(article)) && seen.add(titleKey(article)))
      .slice(0, count);

    const described = new Map((await summarizeArticles(chosen.map(({ id }) => id))).map((article) => [article.id, article]));
    return chosen.flatMap(({ id, match }) => {
      const article = described.get(id);
      return article ? { ...article, match } : [];
    });
  }

  return { searchArticles, summarizeArticles };
}
