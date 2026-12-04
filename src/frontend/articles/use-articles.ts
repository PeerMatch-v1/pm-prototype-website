import { useEffect, useState } from "react";
import { articlesResponse, type Article } from "@/contract/articles";

type Result = { status: "loading" } | { status: "loaded"; articles: Article[] } | { status: "failed" };

async function fetchArticles(signal: AbortSignal): Promise<Result> {
  try {
    const response = await fetch("/api/v1/articles", { signal });
    if (!response.ok) return { status: "failed" };
    return { status: "loaded", articles: articlesResponse.parse(await response.json()).articles };
  } catch {
    return { status: "failed" };
  }
}

/** Loads every article from the API. */
export function useArticles() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetchArticles(controller.signal).then((next) => {
      if (!controller.signal.aborted) setResult(next);
    });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setResult({ status: "loading" });
    setAttempt(attempt + 1);
  }

  return { result, retry };
}
