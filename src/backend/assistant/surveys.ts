import { z } from "zod";
import type { embeddings as kernelEmbeddings } from "../kernel/ai";
import { isOutOfCredits } from "../kernel/ai-errors";
import { EMBEDDING_DIMENSIONS } from "../kernel/embedding-dimensions";
import type { ArticleSummary, Corpus } from "./corpus";
import { createDailyLimit } from "./daily-limit";
import type { Model, ModelMessage, Tool } from "./model";
import type { AssistantRepository, SavedMessage, SavedSurvey } from "./repository";
import type { Citation } from "./schema";
import { describeSettings, type SurveySettings } from "./settings";

export type { SurveySettings };

/** How many earlier messages the model reads. */
const CONTEXT_MESSAGES = 20;
/** Below this match, as a percentage, an article isn't close: the shortlist calls it very weak. */
const CLOSE_FROM = 35;

type Match = { percentage: number; label: "strong" | "moderate" | "weak" | "very_weak" };

/** A cited article, as its card shows it. `key` is how the answer cites it, as `[key]`. */
export type CitedArticle = Omit<ArticleSummary, "abstract"> & { key: string; match: Match };

export type SurveyEvent =
  | { type: "query"; query: string }
  | { type: "text"; delta: string }
  | { type: "citations"; articles: CitedArticle[] }
  | { type: "done"; surveyId: string }
  | { type: "failed"; code: SurveyFailure };

/** Why an answer failed. `provider_quota_exceeded`: OpenRouter is out of credits. */
export type SurveyFailure = "model_failed" | "embedding_failed" | "provider_quota_exceeded";

/** Why an answer failed, from the model's or the search's error. */
function failureOf(error: unknown): SurveyFailure {
  if (isOutOfCredits(error)) return "provider_quota_exceeded";
  return error instanceof SearchFailed ? "embedding_failed" : "model_failed";
}

/** Settings that name fields the corpus doesn't have, which are left out of the model's instructions. */
export type UnknownFields = { refused: "unknown_fields"; fields: string[] };

/** The stream of an answer, or why the question was refused before reaching the model. */
export type Asked = { refused: "not_found" | "daily_limit_reached" } | UnknownFields | { events: AsyncIterable<SurveyEvent> };

/** The settings as changed, or why they weren't. */
export type ChangedSettings = { refused: "not_found" } | UnknownFields | { settings: SurveySettings };

type Embeddings = Pick<typeof kernelEmbeddings, "model" | "embedQuery">;

class SearchFailed extends Error {
  constructor(cause: unknown) {
    super("The search of the corpus failed", { cause });
  }
}

/** The last part of an OpenAlex id, such as W2034. The model cites articles with it. */
const keyOf = (id: string) => id.slice(id.lastIndexOf("/") + 1);

/** Brackets that may cite: `[W1]`, and lists such as `[W1, W2]`. */
const BRACKETS = /\[([^\][]+)\]/g;
const keysIn = (inside: string) => inside.split(/[\s,;]+/).filter(Boolean);

/** The keys an answer cites, in order. */
const citedKeys = (content: string) => [...content.matchAll(BRACKETS)].flatMap(([, inside]) => keysIn(inside));

/**
 * An earlier answer as the model reads it: each bracket that cites an article becomes its quoted
 * title, so the model doesn't take an old key for one the current search returned.
 */
const withTitles = (content: string, titles: Map<string, string>) =>
  content.replace(BRACKETS, (bracket, inside: string) => {
    const named = keysIn(inside).flatMap((key) => titles.get(key) ?? []);
    return named.length > 0 ? named.map((title) => `"${title}"`).join(", ") : bracket;
  });

const searchArguments = z.object({
  query: z.string().trim().min(1).describe("A complete search query, in English, for the articles to find"),
});

const embeddingOutput = z.array(z.number()).length(EMBEDDING_DIMENSIONS);

const INSTRUCTIONS = `You help a user find what the articles in a corpus say about a subject.

The corpus is the small set of scholarly articles this prototype holds: only their titles, abstracts and metadata. You know nothing else: no other articles, no full texts, no web.

For every question:
1. Call the search tool once with a complete search query: rewrite the question, with what the earlier messages say it is about, into a few words that describe the articles to find.
2. Answer in a few sentences, only from the articles the search returned. Cite each article you rely on with its key in brackets, such as [W2034]. Never cite or describe an article the search didn't return, and never add facts that aren't in them.
3. Earlier answers name their articles in quotes, by title. Refer to an article of earlier answers by its title too, never by a key: write a key in brackets only for an article the current search returned.
4. When the search says no article is close, say that this prototype's corpus has nothing close to the question, and cite nothing.

Say plainly, when it matters, that you only know this prototype's corpus, and that this is not a literature search.`;

type Dependencies = {
  repository: AssistantRepository;
  corpus: Corpus;
  embeddings: Embeddings;
  model: Model;
  describeMatch: (match: number) => Match;
  clock: () => Date;
  newId: () => string;
};

export function createSurveys({ repository, corpus, embeddings, model, describeMatch, clock, newId }: Dependencies) {
  const dailyLimit = createDailyLimit({ repository, clock });

  /** The tool that searches the corpus, and the close articles it found. */
  function searchTool(settings: SurveySettings) {
    const found = new Map<string, CitedArticle>();
    const tool: Tool = {
      name: "search",
      description: "Finds the articles of the corpus closest to a search query, within the user's settings.",
      parameters: searchArguments,
      async run(args) {
        const parsed = searchArguments.safeParse(args);
        if (!parsed.success) return "The search needs a search query: a few words that describe the articles to find.";
        const { query } = parsed.data;
        // The answer cites only what the last search found, which is the query shown with it.
        found.clear();
        let embedding: number[];
        try {
          embedding = embeddingOutput.parse(await embeddings.embedQuery(query));
        } catch (error) {
          throw new SearchFailed(error);
        }
        const ranked = await corpus.searchArticles(embedding, embeddings.model, settings);
        const close = ranked
          .map(({ match, ...article }) => ({ ...article, match: describeMatch(match) }))
          .filter(({ match }) => match.percentage >= CLOSE_FROM);
        if (close.length === 0) return `No article in the corpus is close to "${query}".`;

        const lines = close.map(({ abstract, ...article }) => {
          const cited = { ...article, key: keyOf(article.id) };
          found.set(cited.key, cited);
          return [
            `[${cited.key}] ${article.title} (${article.publicationYear})`,
            `Authors: ${article.authors.join(", ") || "unknown"}. Field: ${article.field ?? "unknown"}. Cited by ${article.citedByCount}. Match: ${cited.match.percentage}%.`,
            `Abstract: ${abstract ?? "none"}`,
          ].join("\n");
        });
        return `The articles closest to "${query}", closest first:\n\n${lines.join("\n\n")}`;
      },
    };
    return { tool, found };
  }

  /** The fields of the settings that the corpus doesn't have. The settings go into the model's instructions. */
  async function unknownFields({ fields }: SurveySettings) {
    if (fields.length === 0) return [];
    const known = new Set(await corpus.listFields());
    return fields.filter((field) => !known.has(field));
  }

  /**
   * Streams the answer to a question, and saves both when the answer is complete. The question
   * was counted on `day`, and is given back when the model or the search fails.
   */
  async function* answer(
    userId: string,
    day: string,
    survey: Pick<SavedSurvey, "id" | "title" | "settings" | "messages"> & { isNew: boolean },
    question: string,
  ): AsyncGenerator<SurveyEvent> {
    const { tool, found } = searchTool(survey.settings);
    const earlier = await history(survey.messages.slice(-CONTEXT_MESSAGES));
    const system = `${INSTRUCTIONS}\n\nThe user's settings: ${describeSettings(survey.settings)}`;

    let content = "";
    let searchQuery: string | null = null;
    for await (const event of model.stream({
      system,
      messages: [...earlier, { role: "user", content: question }],
      tools: [tool],
      mustCallTool: true,
    })) {
      if (event.type === "tool_call") {
        const args = searchArguments.safeParse(event.args);
        if (args.success) {
          searchQuery = args.data.query;
          yield { type: "query", query: searchQuery };
        }
      } else if (event.type === "text") {
        content += event.delta;
        yield { type: "text", delta: event.delta };
      } else if (event.type === "failure") {
        const code = failureOf(event.error);
        if (code === "provider_quota_exceeded") console.error("OpenRouter is out of credits.", event.error);
        else console.error(event.error);
        await dailyLimit.refund(userId, day);
        yield { type: "failed", code };
        return;
      }
    }

    const keys = [...new Set(citedKeys(content))];
    const cited = keys.flatMap((key) => found.get(key) ?? []);
    const citations: Citation[] = cited.map(({ id, match }) => ({ articleId: id, match: match.percentage / 100 }));
    const target = survey.isNew ? { id: survey.id, title: survey.title, settings: survey.settings } : { id: survey.id };
    await repository.saveAnswer({
      userId,
      survey: target,
      question,
      answer: { content, model: model.name, searchQuery, citations },
    });
    yield { type: "citations", articles: cited };
    yield { type: "done", surveyId: survey.id };
  }

  /** The articles saved messages cite, by id. The corpus isn't asked when they cite none. */
  async function summariesOf(messages: SavedMessage[]) {
    const ids = [...new Set(messages.flatMap(({ citations }) => citations.map(({ articleId }) => articleId)))];
    return new Map((ids.length > 0 ? await corpus.summarizeArticles(ids) : []).map((article) => [article.id, article]));
  }

  /** Earlier messages as the model reads them: answers name the articles they cited by title. The saved messages don't change. */
  async function history(messages: SavedMessage[]): Promise<ModelMessage[]> {
    const summaries = await summariesOf(messages);
    return messages.map(({ role, content, citations }) => {
      const titles = new Map(
        citations.flatMap(({ articleId }) => {
          const summary = summaries.get(articleId);
          return summary ? [[keyOf(articleId), summary.title] as const] : [];
        }),
      );
      return { role, content: titles.size > 0 ? withTitles(content, titles) : content };
    });
  }

  /** The cited articles of saved messages, as their cards show them. */
  async function withArticles(messages: SavedMessage[]) {
    const summaries = await summariesOf(messages);
    return messages.map(({ id, role, content, searchQuery, citations }) => ({
      id,
      role,
      content,
      searchQuery,
      citations: citations.flatMap(({ articleId, match }) => {
        const summary = summaries.get(articleId);
        if (!summary) return [];
        const { id, title, publicationYear, authors, field, citedByCount } = summary;
        return { id, title, publicationYear, authors, field, citedByCount, key: keyOf(articleId), match: describeMatch(match) };
      }),
    }));
  }

  return {
    /** Starts a survey with a first question. The survey is saved with the answer. */
    async startSurvey(userId: string, { question, settings }: { question: string; settings: SurveySettings }): Promise<Asked> {
      const unknown = await unknownFields(settings);
      if (unknown.length > 0) return { refused: "unknown_fields", fields: unknown };
      const day = await dailyLimit.reserve(userId);
      if (!day) return { refused: "daily_limit_reached" };
      const survey = { id: newId(), title: question.trim(), settings, messages: [], isNew: true };
      return { events: answer(userId, day, survey, question.trim()) };
    },

    /** Asks a question in one of the user's surveys. */
    async askSurvey(userId: string, id: string, question: string): Promise<Asked> {
      const survey = await repository.findSurvey(userId, id);
      if (!survey) return { refused: "not_found" };
      const day = await dailyLimit.reserve(userId);
      if (!day) return { refused: "daily_limit_reached" };
      return { events: answer(userId, day, { ...survey, isNew: false }, question.trim()) };
    },

    /** The user's surveys, newest first, with the fields their settings can choose from. */
    async listSurveys(userId: string) {
      const [surveys, fields] = await Promise.all([repository.listSurveys(userId), corpus.listFields()]);
      return { surveys, fields };
    },

    /** A survey of the user with its messages and the articles they cite. */
    async openSurvey(userId: string, id: string) {
      const survey = await repository.findSurvey(userId, id);
      if (!survey) return undefined;
      return { ...survey, messages: await withArticles(survey.messages) };
    },

    /** Changes the settings later questions of the survey search with. */
    async changeSettings(userId: string, id: string, settings: SurveySettings): Promise<ChangedSettings> {
      const unknown = await unknownFields(settings);
      if (unknown.length > 0) return { refused: "unknown_fields", fields: unknown };
      return (await repository.changeSettings(userId, id, settings)) ? { settings } : { refused: "not_found" };
    },

    /** False when there is no such survey. */
    deleteSurvey: (userId: string, id: string) => repository.deleteSurvey(userId, id),

    /** How many messages the user sent today, in UTC, across surveys and chats, and how many are left. */
    dailyLimit: dailyLimit.usage,
  };
}
