import * as corpus from "../corpus";
import { chatModel, embeddings } from "../kernel/ai";
import { env } from "../kernel/env";
import { describeMatch } from "../recommendations";
import { createLangChainModel } from "./langchain-model";
import { assistantRepository as repository } from "./repository";
import { createSurveys } from "./surveys";

export type { Asked, ChangedSettings, CitedArticle, SurveyEvent, SurveySettings } from "./surveys";

const model = createLangChainModel(chatModel, env.OPENROUTER_CHAT_MODEL);

export const { startSurvey, askSurvey, listSurveys, openSurvey, changeSettings, deleteSurvey, dailyLimit } = createSurveys({
  repository,
  corpus,
  embeddings,
  model,
  describeMatch,
  clock: () => new Date(),
  newId: () => crypto.randomUUID(),
});
