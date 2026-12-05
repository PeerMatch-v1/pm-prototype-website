import { connection } from "next/server";
import { findPlaces, listArticles } from "@/backend/corpus";
import type { ArticlesResponse } from "@/contract/articles";

export async function GET() {
  // Without it, Next.js could answer with the articles there were at build time.
  await connection();

  const [articles, places] = await Promise.all([listArticles(), findPlaces()]);
  const body: ArticlesResponse = { articles, places };
  return Response.json(body);
}
