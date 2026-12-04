import { connection } from "next/server";
import { listArticles } from "@/backend/corpus";
import type { ArticlesResponse } from "@/contract/articles";

export async function GET() {
  // Without it, Next.js could answer with the articles there were at build time.
  await connection();

  const body: ArticlesResponse = { articles: await listArticles() };
  return Response.json(body);
}
