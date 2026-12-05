import type * as corpus from "../corpus";

/** What Recommendations asks the Corpus domain. `index.ts` injects it. */
export type Corpus = Pick<typeof corpus, "rankArticles" | "describeArticles" | "findAuthorsById" | "findCoAuthorIds">;

export type Article = Awaited<ReturnType<Corpus["describeArticles"]>>[number];
export type Author = Article["authors"][number];
