import { z } from "zod";
import type { embeddings } from "../kernel/ai";
import { isOutOfCredits } from "../kernel/ai-errors";
import { EMBEDDING_DIMENSIONS } from "../kernel/embedding-dimensions";

const embeddingOutput = z.array(z.number()).length(EMBEDDING_DIMENSIONS);

export type Embeddings = Pick<typeof embeddings, "model" | "embedQuery">;

export class EmbeddingFailed extends Error {
  /** OpenRouter is out of credits, so trying again can't help until they're topped up. */
  readonly outOfCredits: boolean;

  constructor(cause: unknown) {
    super("The embedding of the submission failed", { cause });
    this.outOfCredits = isOutOfCredits(cause);
  }
}

type Text = { title: string; abstract: string; keywords: string[] };

/** Embeds a submission. The text has the same format as the articles', which makes them comparable. */
export async function embed({ title, abstract, keywords }: Text, embeddings: Embeddings) {
  const text = [title, abstract, keywords.join(", ")].join("\n\n");
  try {
    return embeddingOutput.parse(await embeddings.embedQuery(text));
  } catch (error) {
    throw new EmbeddingFailed(error);
  }
}
