import { z } from "zod";

// GET /api/v1/articles

export const articlesRequest = z.object({
  // Postgres text can't hold a null character.
  query: z.string().trim().refine((text) => !text.includes("\0"), "Invalid character").default(""),
  page: z.coerce.number().pipe(z.int().min(1)).default(1),
});

const article = z.object({
  id: z.string(),
  title: z.string(),
  abstract: z.string().nullable(),
  doi: z.string().nullable(),
  publicationYear: z.int(),
  citedByCount: z.int(),
  /** The primary topic. */
  topic: z.string().nullable(),
  /** In their published order. */
  authors: z.array(
    z.object({ id: z.string(), name: z.string(), institutions: z.array(z.string()) }),
  ),
});

export const articlesResponse = z.object({
  articles: z.array(article),
  page: z.int(),
  pageSize: z.int(),
  /** How many articles match, on every page. */
  total: z.int(),
});

export type Article = z.infer<typeof article>;
export type ArticlesResponse = z.infer<typeof articlesResponse>;
