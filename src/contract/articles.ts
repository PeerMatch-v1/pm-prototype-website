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

const place = z.object({
  /** The institution's name, as the articles' authors give it. */
  name: z.string(),
  countryCode: z.string().nullable(),
  city: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
});

export const articlesResponse = z.object({
  /** Every article, most cited first. */
  articles: z.array(article),
  /** Where the institutions with a known location are. */
  places: z.array(place),
});

export type Article = z.infer<typeof article>;
export type Place = z.infer<typeof place>;
export type ArticlesResponse = z.infer<typeof articlesResponse>;

// GET /api/v1/articles/similar

export const similarArticlesResponse = z.object({
  /** Ids of two articles with similar text. Each pair appears once. */
  pairs: z.array(z.tuple([z.string(), z.string()])),
});

export type SimilarArticlesResponse = z.infer<typeof similarArticlesResponse>;
