import type * as corpus from "../corpus";

/** What Assistant asks the Corpus domain. `index.ts` injects it. */
export type Corpus = Pick<typeof corpus, "searchArticles" | "summarizeArticles" | "listFields">;

export type ArticleSummary = Awaited<ReturnType<Corpus["summarizeArticles"]>>[number];
