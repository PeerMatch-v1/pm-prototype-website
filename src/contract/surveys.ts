import { z } from "zod";

/** How many articles a search can return. */
export const SURVEY_ARTICLES = { least: 3, most: 20 };

const year = z.int().min(1000).max(9999).nullable();

/** What limits the articles a survey's searches return. */
export const surveySettings = z
  .object({
    articles: z.int().min(SURVEY_ARTICLES.least).max(SURVEY_ARTICLES.most),
    /** The fields of the articles' primary topic. Empty for any field. */
    fields: z.array(z.string().min(1).max(200)).max(50),
    minCitedBy: z.int().min(0).nullable(),
    /** Publication years, both included. */
    yearFrom: year,
    yearTo: year,
  })
  .refine(
    ({ yearFrom, yearTo }) => yearFrom === null || yearTo === null || yearFrom <= yearTo,
    "The first year comes before the last",
  );

export type SurveySettings = z.infer<typeof surveySettings>;

export const DEFAULT_SURVEY_SETTINGS: SurveySettings = {
  articles: 5,
  fields: [],
  minCitedBy: null,
  yearFrom: null,
  yearTo: null,
};

const question = z.string().trim().min(1, "Ask a question").max(2000, "Ask in up to 2,000 characters");

// POST /api/v1/surveys

export const newSurvey = z.object({ question, settings: surveySettings });

// POST /api/v1/surveys/[id]/messages

export const newSurveyMessage = z.object({ question });

// PATCH /api/v1/surveys/[id]: takes the settings, and answers with them.

const match = z.object({
  /** From 0 to 100. */
  percentage: z.int(),
  label: z.enum(["strong", "moderate", "weak", "very_weak"]),
});

const citedArticle = z.object({
  /** How the answer cites the article, as `[key]`. */
  key: z.string(),
  id: z.string(),
  title: z.string(),
  publicationYear: z.int(),
  /** In their published order. */
  authors: z.array(z.string()),
  field: z.string().nullable(),
  citedByCount: z.int(),
  /** Its match to the answer's search query. */
  match,
});

/** What the answer to a question streams, one JSON object per line. */
export const surveyEvent = z.discriminatedUnion("type", [
  /** The search query the model wrote. */
  z.object({ type: z.literal("query"), query: z.string() }),
  z.object({ type: z.literal("text"), delta: z.string() }),
  /** The articles the answer cites, in the order it first cites them. */
  z.object({ type: z.literal("citations"), articles: z.array(citedArticle) }),
  /** The answer is saved, in this survey. */
  z.object({ type: z.literal("done"), surveyId: z.string() }),
  /** Nothing is saved, and the message doesn't count. */
  z.object({
    type: z.literal("failed"),
    code: z.enum(["model_failed", "embedding_failed", "provider_quota_exceeded"]),
  }),
]);

export type SurveyEvent = z.infer<typeof surveyEvent>;

// GET /api/v1/surveys

export const surveysResponse = z.object({
  /** The user's surveys, newest first. */
  surveys: z.array(z.object({ id: z.string(), title: z.string(), createdAt: z.iso.datetime() })),
  /** The fields the settings can choose from, largest first. */
  fields: z.array(z.string()),
});

export type SurveysResponse = z.infer<typeof surveysResponse>;

// GET /api/v1/surveys/[id]

const message = z.object({
  id: z.int(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  /** What the model searched with. Null for the user's messages. */
  searchQuery: z.string().nullable(),
  citations: z.array(citedArticle),
});

export const surveyResponse = z.object({
  id: z.string(),
  /** The first question. */
  title: z.string(),
  createdAt: z.iso.datetime(),
  settings: surveySettings,
  /** In order. */
  messages: z.array(message),
});

export type CitedArticle = z.infer<typeof citedArticle>;
export type SurveyMessage = z.infer<typeof message>;
export type SurveyResponse = z.infer<typeof surveyResponse>;

// GET /api/v1/daily-limit

export const dailyLimitResponse = z.object({
  /** Messages sent today, in UTC, across surveys and chats. */
  used: z.int(),
  left: z.int(),
  limit: z.int(),
});

export type DailyLimitResponse = z.infer<typeof dailyLimitResponse>;
