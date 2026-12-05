import { z } from "zod";
import { searchAuthors } from "@/backend/corpus";
import { authorSearch, type AuthorsResponse } from "@/contract/authors";
import { refuse } from "../refuse";

export async function GET(request: Request) {
  const search = authorSearch.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!search.success) return refuse("invalid_request", z.prettifyError(search.error));

  const body: AuthorsResponse = { authors: await searchAuthors(search.data.name) };
  return Response.json(body);
}
