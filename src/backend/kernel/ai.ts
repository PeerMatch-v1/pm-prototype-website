import { OpenAIEmbeddings } from "@langchain/openai";
import { ChatOpenRouter } from "@langchain/openrouter";
import { env } from "./env";

// @langchain/openrouter has no embeddings class, so embeddings go through
// OpenRouter's OpenAI-compatible endpoint.
export const embeddings = new OpenAIEmbeddings({
  apiKey: env.OPENROUTER_API_KEY,
  model: env.OPENROUTER_EMBEDDING_MODEL,
  // The corpus was embedded with its line breaks.
  stripNewLines: false,
  // The user is waiting, and can try again.
  maxRetries: 2,
  timeout: 20_000,
  configuration: { baseURL: "https://openrouter.ai/api/v1" },
});

export const chatModel = new ChatOpenRouter({
  apiKey: env.OPENROUTER_API_KEY,
  model: env.OPENROUTER_CHAT_MODEL,
  // Caps what one call can cost. An answer is a few sentences, far below it.
  maxTokens: 1000,
});
