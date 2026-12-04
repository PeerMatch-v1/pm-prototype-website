import type { NextRequest } from "next/server";
import { listArticles } from "@/backend/corpus";
import { articlesRequest, type ArticlesResponse } from "@/contract/articles";
import { invalidRequest } from "../invalid-request";

export async function GET(request: NextRequest) {
  const input = articlesRequest.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!input.success) return invalidRequest(input.error);

  const body: ArticlesResponse = await listArticles(input.data);
  return Response.json(body);
}
