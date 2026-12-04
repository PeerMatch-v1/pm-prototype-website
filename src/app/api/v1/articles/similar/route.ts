import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { pairSimilarArticles } from "@/backend/corpus";
import type { SimilarArticlesResponse } from "@/contract/articles";

/** Comparing every article is slow, so all visitors share the result. */
async function sharedPairs() {
  "use cache: remote";
  cacheLife("hours");
  return pairSimilarArticles();
}

export async function GET() {
  // Without it, Next.js could answer with the pairs there were at build time.
  await connection();

  const body: SimilarArticlesResponse = { pairs: await sharedPairs() };
  return Response.json(body);
}
