import { expect, test } from "vitest";
import { createListArticles } from "./list-articles";

const details = { abstract: null, doi: null, publicationYear: 2020, citedByCount: 3, topic: null, field: null };

test("gives each article its own authors, with the institutions they had on it", async () => {
  const listArticles = createListArticles({
    findArticles: async () => [
      { id: "W1", title: "Drilling fluids", ...details },
      { id: "W2", title: "Reservoir models", ...details },
    ],
    findAuthors: async () => [
      { articleId: "W1", id: "A2", name: "Rui Costa" },
      { articleId: "W1", id: "A1", name: "Ana Lima" },
      { articleId: "W2", id: "A1", name: "Ana Lima" },
    ],
    findInstitutions: async () => [
      { articleId: "W1", authorId: "A1", name: "UFRJ" },
      { articleId: "W2", authorId: "A1", name: "USP" },
    ],
  });

  expect(await listArticles()).toEqual([
    {
      id: "W1",
      title: "Drilling fluids",
      ...details,
      authors: [
        { id: "A2", name: "Rui Costa", institutions: [] },
        { id: "A1", name: "Ana Lima", institutions: ["UFRJ"] },
      ],
    },
    {
      id: "W2",
      title: "Reservoir models",
      ...details,
      authors: [{ id: "A1", name: "Ana Lima", institutions: ["USP"] }],
    },
  ]);
});
