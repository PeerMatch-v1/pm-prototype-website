import { expect, test } from "vitest";
import { createPairSimilarArticles } from "./pair-similar-articles";

test("pairs two articles once when each is similar to the other", async () => {
  const pairSimilarArticles = createPairSimilarArticles({
    findSimilarArticles: async () => [
      { articleId: "W1", similarId: "W2" },
      { articleId: "W2", similarId: "W1" },
      { articleId: "W3", similarId: "W1" },
    ],
  });

  expect(await pairSimilarArticles()).toEqual([
    ["W1", "W2"],
    ["W1", "W3"],
  ]);
});
