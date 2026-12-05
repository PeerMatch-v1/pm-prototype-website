import { z } from "zod";

/** How many of the closest articles reviewers can be taken from. */
export const ARTICLE_COUNTS = [3, 5, 10, 15, 20];
/** The most reviewers that can be taken from one article. */
export const REVIEWERS_PER_ARTICLE = [1, 2, 3, 4, 5];
/** How far from the user reviewers can be, in kilometers. */
export const DISTANCES = [50, 100, 250, 500, 1000, 2500, 5000];

const oneOf = (choices: number[]) => z.int().refine((value) => choices.includes(value), `Choose ${choices.join(", ")}`);

/** What POST /api/v1/submissions/[id]/run takes. It answers like GET /api/v1/submissions/[id]. */
export const options = z.object({
  articles: oneOf(ARTICLE_COUNTS),
  reviewersPerArticle: oneOf(REVIEWERS_PER_ARTICLE),
  /** Without one, reviewers can be anywhere. */
  range: z
    .object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      kilometers: oneOf(DISTANCES),
    })
    .optional(),
});

export type Options = z.infer<typeof options>;

export const DEFAULT_OPTIONS: Options = { articles: 10, reviewersPerArticle: 1 };

// POST /api/v1/submissions

const text = (name: string, longest: number) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${name}`)
    .max(longest, `The ${name} can have up to ${longest.toLocaleString("en")} characters`);

export const newSubmission = z.object({
  title: text("title", 500),
  abstract: text("abstract", 10_000),
  keywords: z.array(text("keyword", 100)).min(1, "Enter at least one keyword").max(30, "Enter up to 30 keywords"),
  /** The submission authors who are in the corpus. */
  authorIds: z.array(z.string()).max(100),
  options,
});

export const newSubmissionResponse = z.object({ id: z.string() });

export type NewSubmissionResponse = z.infer<typeof newSubmissionResponse>;

// GET /api/v1/submissions

export const submissionsResponse = z.object({
  /** The user's submissions, newest first. */
  submissions: z.array(z.object({ id: z.string(), title: z.string(), createdAt: z.iso.datetime() })),
});

export type SubmissionsResponse = z.infer<typeof submissionsResponse>;

// GET /api/v1/submissions/[id]

const match = z.object({
  /** From 0 to 100. */
  percentage: z.int(),
  label: z.enum(["strong", "moderate", "weak", "very_weak"]),
});

/** The highest education level on record. */
const education = z.enum(["doctorate", "masters", "other"]).nullable();

const otherArticle = z.object({ id: z.string(), title: z.string(), publicationYear: z.int(), match });

const reviewer = z.object({
  id: z.string(),
  name: z.string(),
  /** Where they were when they published the article that led to them. */
  institution: z
    .object({
      name: z.string(),
      countryCode: z.string().nullable(),
      city: z.string().nullable(),
      latitude: z.number().nullable(),
      longitude: z.number().nullable(),
    })
    .nullable(),
  education,
  match,
  /** The article that led to them, which is in `articles`. */
  articleId: z.string(),
  /** What else they wrote among the closest articles, closest first. */
  otherArticles: z.array(otherArticle),
});

const article = z.object({
  id: z.string(),
  title: z.string(),
  abstract: z.string().nullable(),
  publicationYear: z.int(),
  /** Its place among the closest, from 1. Null when it can no longer be compared. */
  place: z.int().nullable(),
  /** Distinctive terms it has in common with the submission, rarest first. Each also stands for its plural. */
  sharedTerms: z.array(z.string()),
  /** In their published order. */
  authors: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      /** From 1. */
      place: z.int(),
      education,
      publicationCount: z.int().nullable(),
      /** The author score, from 0 to 100. */
      score: z.number(),
      /** They wrote the submission, or an article with someone who did. */
      hasConflict: z.boolean(),
      /** They are too far away, or where they are isn't known. */
      isOutOfRange: z.boolean(),
    }),
  ),
});

export const submissionResponse = z.object({
  id: z.string(),
  title: z.string(),
  abstract: z.string(),
  keywords: z.array(z.string()),
  /** The names of the submission authors. */
  authors: z.array(z.string()),
  /** The options behind the shortlist. */
  options,
  /** The shortlist, closest match first. */
  reviewers: z.array(reviewer),
  /** The articles that led to the reviewers. */
  articles: z.array(article),
  /** How many articles of the corpus have each match, from 0% to 100%. */
  matchCounts: z.array(z.int()),
});

export type Match = z.infer<typeof match>;
export type Article = z.infer<typeof article>;
export type Reviewer = z.infer<typeof reviewer>;
export type SubmissionResponse = z.infer<typeof submissionResponse>;
