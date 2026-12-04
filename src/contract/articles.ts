import { z } from "zod";

// GET /api/v1/articles

const article = z.object({
  id: z.string(),
  title: z.string(),
  abstract: z.string().nullable(),
  doi: z.string().nullable(),
  publicationYear: z.int(),
  citedByCount: z.int(),
  /** The primary topic. */
  topic: z.string().nullable(),
  /** The field of the primary topic. */
  field: z.string().nullable(),
  /** In their published order. */
  authors: z.array(
    z.object({ id: z.string(), name: z.string(), institutions: z.array(z.string()) }),
  ),
});

export const articlesResponse = z.object({
  /** Every article, most cited first. */
  articles: z.array(article),
});

export type Article = z.infer<typeof article>;
export type ArticlesResponse = z.infer<typeof articlesResponse>;

// GET /api/v1/articles/similar

export const similarArticlesResponse = z.object({
  /** Ids of two articles with similar text. Each pair appears once. */
  pairs: z.array(z.tuple([z.string(), z.string()])),
});

export type SimilarArticlesResponse = z.infer<typeof similarArticlesResponse>;
