import { articlesResponse, similarArticlesResponse } from "@/contract/articles";
import { useApi } from "@/frontend/use-api";

/** Loads every article from the API. */
export const useArticles = () => useApi("/api/v1/articles", articlesResponse);

/** Loads which articles are similar from the API. */
export const useSimilarArticles = () => useApi("/api/v1/articles/similar", similarArticlesResponse);
