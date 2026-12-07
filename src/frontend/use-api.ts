import { useEffect, useState } from "react";
import type { z } from "zod";
import { errorResponse, type ErrorCode } from "@/contract/error";

/** Without a code, the request failed for a reason the API doesn't name. */
type Failed = { status: "failed"; code?: ErrorCode };
type Answer<Body> = { status: "loaded"; body: Body } | Failed;
type Result<Body> = { status: "loading" } | Answer<Body>;

async function callApi<Body>(path: string, schema: z.ZodType<Body>, init?: RequestInit): Promise<Answer<Body>> {
  try {
    const response = await fetch(path, init);
    const json = await response.json();
    if (!response.ok) return { status: "failed", code: errorResponse.safeParse(json).data?.error.code };
    return { status: "loaded", body: schema.parse(json) };
  } catch {
    return { status: "failed" };
  }
}

/** Sends data to the API. */
export const postToApi = <Body>(path: string, data: unknown, schema: z.ZodType<Body>) =>
  callApi(path, schema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

/** Loads data from the API. */
export function useApi<Body>(path: string, schema: z.ZodType<Body>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<Body>>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    callApi(path, schema, { signal: controller.signal }).then((next) => {
      if (!controller.signal.aborted) setResult(next);
    });
    return () => controller.abort();
  }, [path, schema, attempt]);

  function retry() {
    setResult({ status: "loading" });
    setAttempt(attempt + 1);
  }

  /** Loads again, and keeps showing the current answer until the new one arrives. */
  const refresh = () => setAttempt(attempt + 1);

  /** Shows a newer answer, such as the one to a change. */
  const replace = (body: Body) => setResult({ status: "loaded", body });

  return { result, retry, refresh, replace };
}
