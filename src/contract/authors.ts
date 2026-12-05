import { z } from "zod";

// GET /api/v1/authors?name=

export const authorSearch = z.object({ name: z.string().trim().min(2).max(100) });

const author = z.object({
  id: z.string(),
  name: z.string(),
  // These tell people of the same name apart.
  institution: z.string().nullable(),
  publicationCount: z.int().nullable(),
  /** The title of their most cited article in the corpus. */
  article: z.string().nullable(),
});

export const authorsResponse = z.object({
  /** The few authors who match best. */
  authors: z.array(author),
});

export type Author = z.infer<typeof author>;
export type AuthorsResponse = z.infer<typeof authorsResponse>;
