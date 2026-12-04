import { useEffect, useState } from "react";
import type { z } from "zod";
import { articlesResponse, similarArticlesResponse } from "@/contract/articles";

type Result<Body> = { status: "loading" } | { status: "loaded"; body: Body } | { status: "failed" };

async function load<Body>(path: string, schema: z.ZodType<Body>, signal: AbortSignal): Promise<Result<Body>> {
  try {
    const response = await fetch(path, { signal });
    if (!response.ok) return { status: "failed" };
    return { status: "loaded", body: schema.parse(await response.json()) };
  } catch {
    return { status: "failed" };
  }
}

function useApi<Body>(path: string, schema: z.ZodType<Body>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<Body>>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    load(path, schema, controller.signal).then((next) => {
      if (!controller.signal.aborted) setResult(next);
    });
    return () => controller.abort();
  }, [path, schema, attempt]);

  function retry() {
    setResult({ status: "loading" });
    setAttempt(attempt + 1);
  }

  return { result, retry };
}

/** Loads every article from the API. */
export const useArticles = () => useApi("/api/v1/articles", articlesResponse);

/** Loads which articles are similar from the API. */
export const useSimilarArticles = () => useApi("/api/v1/articles/similar", similarArticlesResponse);
