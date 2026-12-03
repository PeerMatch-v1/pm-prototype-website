import { OpenAIEmbeddings } from "@langchain/openai";
import { ChatOpenRouter } from "@langchain/openrouter";
import { env } from "@/lib/env";

// @langchain/openrouter has no embeddings class, so embeddings go through
// OpenRouter's OpenAI-compatible endpoint.
export const embeddings = new OpenAIEmbeddings({
  apiKey: env.OPENROUTER_API_KEY,
  model: env.OPENROUTER_EMBEDDING_MODEL,
  configuration: { baseURL: "https://openrouter.ai/api/v1" },
});

export const chatModel = new ChatOpenRouter({
  apiKey: env.OPENROUTER_API_KEY,
  model: env.OPENROUTER_CHAT_MODEL,
});
