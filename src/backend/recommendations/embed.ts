import type { embeddings } from "../kernel/ai";

export type Embeddings = Pick<typeof embeddings, "model" | "embedQuery">;

export class EmbeddingFailed extends Error {
  constructor(cause: unknown) {
    super("The embedding of the submission failed", { cause });
  }
}

type Text = { title: string; abstract: string; keywords: string[] };

/** Embeds a submission. The text has the same format as the articles', which makes them comparable. */
export async function embed({ title, abstract, keywords }: Text, embeddings: Embeddings) {
  const text = [title, abstract, keywords.join(", ")].join("\n\n");
  try {
    return await embeddings.embedQuery(text);
  } catch (error) {
    throw new EmbeddingFailed(error);
  }
}
