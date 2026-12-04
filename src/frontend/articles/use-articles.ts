import { useEffect, useState } from "react";
import { articlesResponse, type ArticlesResponse } from "@/contract/articles";

type Result = { status: "loaded"; data: ArticlesResponse } | { status: "failed" };

async function fetchArticles(search: string, signal: AbortSignal): Promise<Result> {
  try {
    const response = await fetch(`/api/v1/articles?${search}`, { signal });
    if (!response.ok) return { status: "failed" };
    return { status: "loaded", data: articlesResponse.parse(await response.json()) };
  } catch {
    return { status: "failed" };
  }
}

/** Loads one page of articles from the API. */
export function useArticles(query: string, page: number) {
  const [attempt, setAttempt] = useState(0);
  const search = new URLSearchParams({ query, page: String(page) }).toString();
  const request = `${search} ${attempt}`;
  const [latest, setLatest] = useState<{ request: string; result: Result }>();

  useEffect(() => {
    const controller = new AbortController();
    fetchArticles(search, controller.signal).then((result) => {
      if (!controller.signal.aborted) setLatest({ request, result });
    });
    return () => controller.abort();
  }, [search, request]);

  return {
    // A result for an earlier search doesn't count.
    result: latest?.request === request ? latest.result : ({ status: "loading" } as const),
    retry: () => setAttempt(attempt + 1),
  };
}
